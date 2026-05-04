using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CareConnect_MVP.Services;
using CareConnect_MVP.DTOs;
using CareConnect_MVP.Extensions;
using Microsoft.Extensions.Logging;

namespace CareConnect_MVP.Controllers.Api
{
    [Route("api/caregiver")]
    [ApiController]
    [Authorize(Roles = "Caregiver")]
    public class CaregiverApiController : ControllerBase
    {
        private readonly ICaregiverService _caregiverService;
        private readonly ILogger<CaregiverApiController> _logger;

        public CaregiverApiController(ICaregiverService caregiverService,
                                      ILogger<CaregiverApiController> logger)
        {
            _caregiverService = caregiverService;
            _logger = logger;
        }

        // GET api/caregiver/dashboard
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboard([FromQuery] string? task)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var dashboard = await _caregiverService.GetDashboardAsync(userId, task);
            if (dashboard == null)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Caregiver not found" });

            return Ok(dashboard);
        }

        // GET api/caregiver/availability
        [HttpGet("availability")]
        public async Task<ActionResult<IEnumerable<AvailabilityDto>>> GetAvailability()
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var slots = await _caregiverService.GetAvailabilityAsync(userId);
            if (slots == null)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Caregiver not found" });

            return Ok(slots);
        }

        // GET api/caregiver/availability/{id}
        [HttpGet("availability/{id}")]
        public async Task<ActionResult<AvailabilityDto>> GetAvailabilityById(int id)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var slot = await _caregiverService.GetAvailabilityByIdAsync(userId, id);
            if (slot == null)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Slot not found" });

            return Ok(slot);
        }

        // POST api/caregiver/availability
        [HttpPost("availability")]
        public async Task<ActionResult<AvailabilityDto>> AddAvailability([FromBody] AvailabilitySlotCreateDto model)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape
                {
                    Title = "Unauthorized",
                    Message = "Invalid or missing user ID."
                });

            try
            {
                var created = await _caregiverService.AddAvailabilityAsync(userId, model);

                // Guard against null before dereferencing
                if (created == null)
                {
                    return Conflict(new ApiErrorShape
                    {
                        Title = "Conflict",
                        Message = "Unable to create slot. It may overlap with an existing slot or be invalid."
                    });
                }

                return CreatedAtAction(nameof(GetAvailabilityById), new { id = created.Id }, created);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new ApiErrorShape
                {
                    Title = "Validation Error",
                    Message = ex.Message
                });
            }
        }



        [HttpPut("availability/{id}")]
        public async Task<IActionResult> UpdateAvailability(int id, [FromBody] AvailabilitySlotUpdateDto model)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            try
            {
                var success = await _caregiverService.UpdateAvailabilityAsync(userId, id, model);
                if (!success)
                    return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Slot not found." });

                // Success message
                return Ok(new ApiErrorShape { Title = "Success", Message = "The slot was successfully edited/changed." });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new ApiErrorShape { Title = "Validation Error", Message = ex.Message });
            }
        }


        // DELETE api/caregiver/availability/{id}
        [HttpDelete("availability/{id}")]
        public async Task<IActionResult> DeleteAvailability(int id)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var deleted = await _caregiverService.DeleteAvailabilityAsync(userId, User, id);
            if (deleted == null)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Slot not found" });

            return Ok(deleted);
        }

        // GET api/caregiver/calendar
        [HttpGet("calendar")]
        public async Task<ActionResult<CaregiverCalendarDto>> GetCalendar()
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var calendar = await _caregiverService.GetCalendarAsync(userId);
            if (calendar == null)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Caregiver not found" });

            return Ok(calendar);
        }

        // GET api/caregiver/appointments/{appointmentId}
        [HttpGet("appointments/{appointmentId}")]
        public async Task<ActionResult<AppointmentDto>> GetAppointmentDetails(int appointmentId)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var appointment = await _caregiverService.GetAppointmentDetailsAsync(userId, appointmentId);
            if (appointment == null)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Appointment not found or access denied." });

            return Ok(appointment);
        }

        // GET api/caregiver/profile
        [HttpGet("profile")]
        public async Task<ActionResult<UserProfileDto>> GetCaregiverProfile()
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var profile = await _caregiverService.GetProfileAsync(userId);
            if (profile == null)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "Profile not found" });

            return Ok(profile);
        }

        // POST api/caregiver/edit
        [HttpPost("edit")]
        public async Task<IActionResult> EditCaregiverProfile([FromBody] UpdateUserProfileRequest updated)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new ApiErrorShape { Title = "Unauthorized", Message = "Invalid or missing user ID." });

            var success = await _caregiverService.UpdateProfileAsync(userId, updated);
            if (!success)
                return NotFound(new ApiErrorShape { Title = "Not Found", Message = "User not found" });

            return Ok(new { message = "Profile updated successfully" });
        }
    }
}
