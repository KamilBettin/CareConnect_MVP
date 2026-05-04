using CareConnect_MVP.Models;
using CareConnect_MVP.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using CareConnect_MVP.Extensions;

namespace CareConnect_MVP.Controllers
{
    [Route("api/admin")]
    [Authorize(Roles = "Admin")]
    [ApiController]
    public class AdminController : ControllerBase
    {
        private readonly CareConnectContext _context;
        private readonly ILogger _logger;

        public AdminController(CareConnectContext context, ILogger<AdminController> logger)
        {
            _context = context;
            _logger = logger;
        }

        // GET: api/admin/users
        [HttpGet("users")]
        public async Task<ActionResult<IEnumerable<User>>> GetUsers()
        {
            if (!User.TryGetUserId(out var _))
            {
                _logger.LogWarning("Unauthorized admin request: missing/invalid user ID claim.");
                return Problem(
                    title: "Unauthorized",
                    detail: "Invalid or missing user ID.",
                    statusCode: StatusCodes.Status401Unauthorized
                );
            }
            try
            {
                var users = await _context.Users.ToListAsync();
                return Ok(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to fetch users");
                return Problem(
                    title: "Server error",
                    detail: "Failed to fetch users.",
                    statusCode: StatusCodes.Status500InternalServerError
                );
            }
        }

        // DELETE: api/admin/users/{id}
        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            if (!User.TryGetUserId(out var _))
            {
                _logger.LogWarning("Unauthorized admin delete request: missing/invalid user ID claim.");
                return Problem(
                    title: "Unauthorized",
                    detail: "Invalid or missing user ID.",
                    statusCode: StatusCodes.Status401Unauthorized
                );
            }
            try
            {
                var user = await _context.Users.FindAsync(id);
                if (user == null)
                    return NotFound(new { message = "User not found" });

                _context.Users.Remove(user);
                await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to delete user with id {UserId}", id);
                return Problem(
                    title: "Server error",
                    detail: "Failed to delete user.",
                    statusCode: StatusCodes.Status500InternalServerError
                );
            }
        }
    }
}
