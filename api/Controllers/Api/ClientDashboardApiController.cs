using Microsoft.AspNetCore.Mvc;
using CareConnect_MVP.Models;
using CareConnect_MVP.Data;
using CareConnect_MVP.DAL;
using Microsoft.Extensions.Logging;
using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using CareConnect_MVP.DTOs;
using CareConnect_MVP.Extensions;

namespace CareConnect_MVP.Controllers.Api
{
    [Authorize(Roles ="Client")]
    [Route("api/[controller]")]
    [ApiController]

    public class ClientDashboardApiController : ControllerBase
    {
        private readonly IAppointmentRepository _appointmentRepository;
        private readonly CareConnectContext _context;
        private readonly ILogger<ClientDashboardApiController> _logger;

        public ClientDashboardApiController(
        IAppointmentRepository appointmentRepository,
        CareConnectContext context,
        ILogger<ClientDashboardApiController> logger)
        {
            _context = context;
            _appointmentRepository = appointmentRepository;
            _logger = logger;
        }

        // Helper mapper to avoid circular references
        private static AppointmentDto ToDto(Appointment a)
        {
            return new AppointmentDto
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
        }

        // GET: api/clientdashboardapi/upcoming
        [HttpGet("upcoming")]
        public async Task<IActionResult> GetUpcomingAppointmentsForDashboard()
        {
             // Prefer graceful 401 rather than throwing here
                
            if (!User.TryGetUserId(out var userId))
            {
                _logger.LogWarning("Unauthorized access attempt: Missing or invalid user ID claim.");
                return Problem(
                    title: "Unauthorized",
                    detail: "Invalid or missing user ID.",
                    statusCode: StatusCodes.Status401Unauthorized
                );
            }
            try
            {
                var user = await _context.Users.FindAsync(userId);
                var username = user?.FullName ?? User.Identity?.Name ?? "Client";

                var upcoming = await _appointmentRepository.GetUpcomingAppointmentsAsync(userId, 5);

                var response = new
                {
                    Username = username,
                    UpcomingAppointments = upcoming
                        .OrderBy(a => a.DateTime)
                        .Select(ToDto)
                        .ToList()
                };

                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading upcoming appointments for user ID {UserId}", userId);
                return Problem(
                    title: "Server error",
                    detail: "An error occurred while loading upcoming appointments.",
                    statusCode: StatusCodes.Status500InternalServerError
                );
            }
        }
    }
}