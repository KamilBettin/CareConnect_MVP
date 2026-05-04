using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using System;
using System.Threading.Tasks;
using CareConnect_MVP.Models;
using CareConnect_MVP.DAL;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using CareConnect_MVP.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Internal;
using CareConnect_MVP.DTOs;
using CareConnect_MVP.Extensions;

namespace CareConnect_MVP.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Client")]
    public class AppointmentApiController : ControllerBase
    {
        private readonly IAppointmentRepository _appointmentRepo;
        private readonly IAvailabilityRepository _availabilityRepo;
        private readonly IUserRepository _userRepo;
        private readonly CareConnectContext _context;
        private readonly ILogger<AppointmentApiController> _logger;

        public AppointmentApiController(
        CareConnectContext context,
        IAppointmentRepository appointmentRepo,
        IAvailabilityRepository availabilityRepo,
        IUserRepository userRepo,
        ILogger<AppointmentApiController> logger)
        {
            _context = context;
            _appointmentRepo = appointmentRepo;
            _availabilityRepo = availabilityRepo;
            _userRepo = userRepo;
            _logger = logger;
        }

        // Centralized mapper to DTO (avoids circular references)
        private static AppointmentDto ToDto(Appointment a) => new AppointmentDto
        {
            AppointmentId = a.AppointmentId,
            CaregiverId = a.CaregiverId,
            ClientId = a.ClientId,
            DateTime = a.DateTime,
            CreatedAt = a.CreatedAt,
            Task = a.Task,
            Location = a.Location,
            UseDefaultLocation = a.UseDefaultLocation,
            Comment = a.Comment,
            CaregiverName = a.Caregiver?.User?.FullName,
            ClientName = a.Client?.FullName
        };

        // GET: api/AppointmentApi/dashboard
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboard()
        {
            try
            {
                if (!User.TryGetUserId(out var userId))
                {
                    _logger.LogWarning("User ID not found or invalid in claims.");
                    return Problem(title: "Unauthorized", detail: "Invalid user ID.", statusCode: StatusCodes.Status401Unauthorized);
                }

                var user = await _userRepo.GetByIdAsync(userId);

                var upcoming = await _appointmentRepo.GetUpcomingAppointmentsAsync(userId, 5);
                var all = await _appointmentRepo.GetAppointmentsByUserIdAsync(userId);

                var model = new
                {
                    Username = user?.FullName ?? "Unknown",
                    UpcomingAppointments = upcoming
                        .OrderBy(a => a.DateTime)
                        .Select(ToDto)
                        .ToList(),
                    Appointments = all
                        .OrderByDescending(a => a.DateTime)
                        .Select(ToDto)
                        .ToList()
                };

                return Ok(model);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading client dashboard.");
                return StatusCode(500, "An error occurred while loading your dashboard.");
            }
        }

        // GET: api/AppointmentApi/for-caregiver/5
        [HttpGet("for-caregiver/{caregiverId}")]
        public async Task<IActionResult> GetAppointmentsForCaregiver(int caregiverId)
        {
            var appointments = await _appointmentRepo.GetByCaregiverIdAsync(caregiverId);
            return Ok(appointments.Select(ToDto));
        }

        // GET: api/AppointmentApi/create-form
        [HttpGet("create-form")]
        public async Task<IActionResult> GetCreateFormData([FromQuery] DateTime? dateTime)
        {
            try
            {
                if (!User.TryGetUserId(out var userId))
                    return Problem(title: "Unauthorized", detail: "Invalid user ID.", statusCode: StatusCodes.Status401Unauthorized);

                var user = await _userRepo.GetByIdAsync(userId);

                DateTime start = dateTime ?? DateTime.Now;
                DateTime end = start.AddHours(1);

                var caregivers = await _availabilityRepo.GetAvailableCaregiversAsync(start, end);

                var formData = new
                {
                    DefaultAddress = user?.Address ?? "",
                    AvailableCaregivers = caregivers
                        .Where(c => c.User != null)
                        .Select(c => new
                        {
                            caregiverId = c.CaregiverId,
                            fullName = c.User!.FullName
                        }),
                    DefaultDateTime = dateTime,
                    UseDefaultLocation = true
                };

                return Ok(formData);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading appointment creation data.");
                return StatusCode(500, "An error occurred while preparing the appointment form.");
            }
        }

        // POST: api/AppointmentApi/create
        [HttpPost("create")]
        public async Task<IActionResult> CreateAppointment([FromBody] AppointmentCreateRequestDto model, [FromQuery] string? otherTask)
        {
            if (!ModelState.IsValid)
                return BadRequest(new ValidationProblemDetails(ModelState) { Status = StatusCodes.Status400BadRequest, Title = "Validation error" });

            var startTime = model.DateTime;
            var endTime = startTime.AddHours(1);

            _logger.LogDebug("Checking caregiver availability: CaregiverId={CaregiverId}, Start={Start}, End={End}", model.CaregiverId, startTime, endTime);

            var isAvailable = await _availabilityRepo.IsAvailableAsync(model.CaregiverId, startTime, endTime);
            if (!isAvailable)
            {
                return BadRequest(new ValidationProblemDetails
                {
                    Title = "Validation error",
                    Detail = "Caregiver is not available at this time.",
                    Status = StatusCodes.Status400BadRequest
                });
            }

            if (model.Task == "Other" && !string.IsNullOrWhiteSpace(otherTask))
            {
                model.Task = otherTask;
            }

            try
            {
                if (!User.TryGetUserId(out var userId))
                {
                    _logger.LogWarning("Unable to identify logged-in user");
                    return Problem(title: "Unauthorized", detail: "Unable to identify logged-in user.", statusCode: StatusCodes.Status401Unauthorized);
                }

                var client = await _userRepo.GetByIdAsync(userId);
                if (client == null)
                {
                    _logger.LogWarning("Logged-in user not found in database");
                    return NotFound("Logged-in user not found in database");
                }

                // Enforce location rule
                if (!model.UseDefaultLocation && string.IsNullOrWhiteSpace(model.Location))
                {
                    ModelState.AddModelError(nameof(model.Location), "Location is required when default location is not used.");
                    return BadRequest(new ValidationProblemDetails(ModelState)
                    {
                        Status = StatusCodes.Status400BadRequest,
                        Title = "Validation error"
                    });
                }

                var caregiver = await _context.Caregivers
                    .Include(c => c.User)
                    .FirstOrDefaultAsync(c => c.CaregiverId == model.CaregiverId);

                if (caregiver == null)
                {
                    _logger.LogWarning("Selected caregiver is invalid");
                    return BadRequest(new ValidationProblemDetails
                    {
                        Title = "Validation error",
                        Detail = "Selected caregiver is invalid.",
                        Status = StatusCodes.Status400BadRequest
                    });
                }

                var appointment = new Appointment
                {
                    CaregiverId = model.CaregiverId,
                    ClientId = userId,
                    DateTime = model.DateTime,
                    CreatedAt = DateTime.Now,
                    Task = model.Task,
                    Comment = string.IsNullOrWhiteSpace(model.Comment) ? null : model.Comment,
                    UseDefaultLocation = model.UseDefaultLocation,
                    Location = model.UseDefaultLocation ? (client.Address ?? "") : (model.Location ?? "")
                };

                _logger.LogInformation("Creating appointment: ClientId={ClientId}, CaregiverId={CaregiverId}", appointment.ClientId, appointment.CaregiverId);

                await _appointmentRepo.AddAsync(appointment);
                return Ok(new { message = "Appointment created successfully!" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating appointment.");
                return StatusCode(500, "An error occurred while creating the appointment.");
            }
        }

        // GET: api/AppointmentApi/available-caregivers
        [HttpGet("available-caregivers")]
        public async Task<IActionResult> GetAvailableCaregivers([FromQuery] DateTime dateTime)
        {
            try
            {
                var start = dateTime;
                var end = start.AddHours(1);

                var caregivers = await _availabilityRepo.GetAvailableCaregiversAsync(start, end);

                var result = caregivers
                    .Where(c => c.User != null)
                    .Select(c => new
                    {
                        caregiverId = c.CaregiverId,
                        fullName = c.User!.FullName
                    });

                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching available caregivers.");
                return StatusCode(500, "An error occurred while fetching caregivers.");
            }
        }

        // GET: api/AppointmentApi/edit/{id}
        [HttpGet("edit/{id}")]
        public async Task<IActionResult> GetAppointmentForEdit(int id)
        {
            try
            {
                var appointment = await _appointmentRepo.GetByIdAsync(id);
                if (appointment == null)
                {
                    _logger.LogWarning("Appointment with ID {AppointmentId} not found for editing", id);
                    return NotFound("Appointment not found.");
                }

                if (!User.TryGetUserId(out var userId))
                {
                    _logger.LogWarning("Invalid user ID in Edit GET");
                    return Problem(title: "Unauthorized", detail: "Invalid user ID.", statusCode: StatusCodes.Status401Unauthorized);
                }

                var user = await _userRepo.GetByIdAsync(userId);

                DateTime start = appointment.DateTime;
                DateTime end = start.AddHours(1);

                var caregivers = await _availabilityRepo.GetAvailableCaregiversAsync(start, end);

                var response = new
                {
                    appointment = ToDto(appointment),
                    defaultAddress = user?.Address ?? "",
                    availableCaregivers = caregivers
                        .Where(c => c.User != null)
                        .Select(c => new
                        {
                            caregiverId = c.CaregiverId,
                            fullName = c.User!.FullName
                        }),
                };

                return Ok(response);
            }
            catch (KeyNotFoundException ex)
            {
                _logger.LogWarning(ex, "Appointment with ID {AppointmentId} not found", id);
                return NotFound("Appointment not found.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving appointment for edit");
                return StatusCode(500, "An error occurred while retrieving the appointment.");
            }
        }

        // PUT: api/AppointmentApi/edit/{id}
        [HttpPut("edit/{id}")]
        public async Task<IActionResult> EditAppointment(int id, [FromBody] AppointmentUpdateRequestDto model, [FromQuery] string? otherTask)
        {
            // Validate model state
            if (!ModelState.IsValid)
                return BadRequest(new ValidationProblemDetails(ModelState) { Status = StatusCodes.Status400BadRequest, Title = "Validation error" });

            // Graceful unauthorized response if user ID is missing or invalid
            if (id != model.AppointmentId)
            {
                _logger.LogWarning("Appointment ID mismatch: route ID {RouteId}, model ID {ModelId}", id, model.AppointmentId);
                return BadRequest(new ValidationProblemDetails
                {
                    Title = "Validation error",
                    Detail = "Appointment ID mismatch.",
                    Status = StatusCodes.Status400BadRequest
                });
            }

            if (model.Task == "Other" && !string.IsNullOrWhiteSpace(otherTask))
            {
                model.Task = otherTask;
            }

            // Enforce location rule
            if (!model.UseDefaultLocation && string.IsNullOrWhiteSpace(model.Location))
            {
                ModelState.AddModelError(nameof(model.Location), "Location is required when default location is not used.");
                return BadRequest(new ValidationProblemDetails(ModelState)
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "Validation error"
                });
            }

            var startTime = model.DateTime;
            var endTime = startTime.AddHours(1);

            if (!User.TryGetUserId(out var userId))
            {
                _logger.LogWarning("Unable to identify logged-in user during appointment edit");
                return Problem(title: "Unauthorized", detail: "Unable to identify logged-in user.", statusCode: StatusCodes.Status401Unauthorized);
            }

            try
            {
                var existing = await _appointmentRepo.GetByIdAsync(id);
                if (existing == null)
                    return NotFound("Appointment not found.");

                // Ownership guard: only the client who owns the appointment can edit
                if (existing.ClientId != userId)
                {
                    _logger.LogWarning("User {UserId} attempted to edit appointment {AppointmentId} not owned by them.", userId, id);
                    return NotFound("Appointment not found."); // or Forbid() for 403
                }

                var user = await _userRepo.GetByIdAsync(userId);
                if (user == null)
                    return NotFound("User not found.");

                var caregiver = await _context.Caregivers
                    .Include(c => c.User)
                    .FirstOrDefaultAsync(c => c.CaregiverId == model.CaregiverId);

                if (caregiver?.User == null)
                {
                    _logger.LogWarning("Selected caregiver is invalid during appointment edit");
                    return BadRequest(new ValidationProblemDetails
                    {
                        Title = "Validation error",
                        Detail = "Selected caregiver is invalid.",
                        Status = StatusCodes.Status400BadRequest
                    });
                }

                var isAvailable = await _availabilityRepo.IsAvailableAsync(model.CaregiverId, startTime, endTime);
                if (!isAvailable)
                {
                    _logger.LogWarning("Caregiver not available during appointment edit: CaregiverId={CaregiverId}, Start={Start}, End={End}", model.CaregiverId, startTime, endTime);
                    return BadRequest(new ValidationProblemDetails
                    {
                        Title = "Validation error",
                        Detail = "Caregiver is not available at this time.",
                        Status = StatusCodes.Status400BadRequest
                    });
                }

                // Apply changes
                existing.DateTime = model.DateTime;
                existing.Task = model.Task;
                existing.Comment = string.IsNullOrWhiteSpace(model.Comment) ? null : model.Comment;
                existing.CaregiverId = model.CaregiverId;
                existing.ClientId = userId;
                existing.UseDefaultLocation = model.UseDefaultLocation;
                existing.Location = model.UseDefaultLocation ? (user.Address ?? "") : (model.Location ?? "");

                await _appointmentRepo.UpdateAsync(existing);
                return Ok(new { message = "Appointment updated successfully!" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating appointment");
                return StatusCode(500, "An error occurred while updating the appointment.");
            }
        }

        // GET: api/AppointmentApi/delete/{id}
        [HttpGet("delete/{id}")]
        public async Task<IActionResult> GetAppointmentForDelete(int id)
        {
            try
            {
                var appointment = await _appointmentRepo.GetByIdAsync(id);
                if (appointment == null)
                {
                    _logger.LogWarning("Appointment with ID {AppointmentId} not found", id);
                    return NotFound("Appointment not found.");
                }

                return Ok(ToDto(appointment));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error in Delete (GET)");
                return StatusCode(500, "An error occurred while retrieving the appointment.");
            }
        }

        // DELETE: api/AppointmentApi/delete/{id}]
        [HttpDelete("delete/{id}")]
        public async Task<IActionResult> DeleteAppointment(int id)
        {
            try
            {
                // Graceful unauthorized response if user ID is missing or invalid
                if (!User.TryGetUserId(out var userId))
                {
                    _logger.LogWarning("Unauthorized access attempt: Missing or invalid user ID claim.");
                    return Problem(
                        title: "Unauthorized",
                        detail: "Invalid user ID.",
                        statusCode: StatusCodes.Status401Unauthorized
                    );
                }

            var existing = await _appointmentRepo.GetByIdAsync(id);
                if (existing == null)
                    return NotFound("Appointment not found.");

                if (existing.ClientId != userId)
                    return NotFound("Appointment not found."); // or Forbid() for 403

                await _appointmentRepo.DeleteAsync(id);
                return Ok(new { message = "Appointment deleted successfully." });
            }
            catch (KeyNotFoundException ex)
            {
                _logger.LogError(ex, "Appointment with ID {AppointmentId} not found during deletion", id);
                return NotFound("Appointment not found.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting appointment");
                return StatusCode(500, "An error occurred while deleting the appointment.");
            }
        }

        // GET: api/AppointmentApi/caregivers
        [HttpGet("caregivers")]
        public async Task<IActionResult> GetCaregiverList()
        {
            try
            {
                var caregivers = await _userRepo.GetCaregiversAsync();
                return Ok(caregivers);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading caregiver list");
                return StatusCode(500, "An error occurred while loading caregivers.");
            }
        }

        // GET: api/AppointmentApi/all
        [HttpGet("all")]
        public async Task<IActionResult> GetAllAppointments([FromQuery] bool hideExpired = false)
        {
            try
            {
                if (!User.TryGetUserId(out var userId))
                {
                    _logger.LogWarning("User ID not found or invalid in claims.");
                    return Problem(title: "Unauthorized", detail: "Invalid user ID.", statusCode: StatusCodes.Status401Unauthorized);
                }

                var appointments = await _appointmentRepo.GetAppointmentsByUserIdAsync(userId);
                var now = DateTime.Now;

                var filtered = appointments
                    .Where(a => !hideExpired || a.DateTime >= now)
                    .OrderBy(a => a.DateTime)
                    .Select(ToDto)
                    .ToList();

                _logger.LogInformation("Loaded {Count} appointments for user ID: {UserId}", filtered.Count, userId);

                return Ok(filtered);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading appointments.");
                return StatusCode(500, "An error occurred while loading your appointments.");
            }
        }
    }
}