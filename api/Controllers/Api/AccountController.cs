using CareConnect_MVP.Data;
using CareConnect_MVP.Models;
using CareConnect_MVP.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CareConnect_MVP.Extensions;

namespace CareConnect_MVP.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AccountController : Controller
    {

        private readonly CareConnectContext _context;
        private readonly ILogger<AccountController> _logger;
        private readonly IConfiguration _config;


        public AccountController(CareConnectContext context, ILogger<AccountController> logger, IConfiguration config)
        {
            _context = context;
            _logger = logger;
            _config = config;
        }

        // ----------------------------
        // REGISTER
        // ----------------------------
        [HttpPost("register")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest model)
        {
            _logger.LogInformation("Admin {Admin} initiated user registration for email {Email}",
                User.Identity?.Name ?? "Unknown", model.Email);

            if (!ModelState.IsValid)
            {
                _logger.LogWarning("Invalid registration model for email {Email}", model.Email);
                return BadRequest(ModelState);
            }
            // Normalize inputs
            model.Email = model.Email?.Trim() ?? string.Empty;
            model.Role = model.Role?.Trim() ?? string.Empty;

            if (model.Password != model.PasswordConfirm)
            {
                _logger.LogWarning("Password mismatch for registration attempt with email {Email}", model.Email);
                return BadRequest(new { message = "Passwords do not match" });
            }

            if (await _context.Users.AnyAsync(u => u.Email == model.Email))
            {
                _logger.LogWarning("Attempt to register already existing email: {Email}", model.Email);
                return BadRequest(new { message = "Email already registered" });
            }


            try
            {
                var user = new User
                {
                    FullName = model.FullName,
                    Email = model.Email,
                    Phone = model.Phone,
                    Role = model.Role,
                    Address = model.Address,
                    EmergencyContact = model.EmergencyContact
                };
                user.SetPassword(model.Password);

                // If the role is Caregiver, create a Caregiver profile
                if (model.Role == "Caregiver")
                {
                    user.Caregiver = new Caregiver
                    {
                        Specialty = model.Specialty ?? "",
                        IsAvailable = true
                    };
                }

                _context.Users.Add(user);
                await _context.SaveChangesAsync();

                _logger.LogInformation("New user {Email} registered successfully by Admin {Admin}",
                    model.Email, User.Identity?.Name ?? "Unknown");

                return Ok(new { message = "User created", userId = user.UserId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while registering user {Email}", model.Email);
                return Problem(
                    title: "Server error",
                    detail: "Internal server error during registration.",
                    statusCode: StatusCodes.Status500InternalServerError
                );
            }
        }

        // ----------------------------
        // LOGIN
        // ----------------------------
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            _logger.LogInformation("Login attempt for {Email}", request.Email);

            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
            {
                _logger.LogWarning("Login failed: Missing credentials for {Email}", request.Email);
                return BadRequest(new { message = "Email and password are required." });
            }

            var email = request.Email.Trim();

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null)
            {
                _logger.LogWarning("Login failed: No user found for {Email}", request.Email);
                return Unauthorized(new { message = "Invalid email or password." });
            }

            if (!user.VerifyPassword(request.Password))
            {
                _logger.LogWarning("Login failed: Incorrect password for {Email}", request.Email);
                return Unauthorized(new { message = "Invalid email or password." });
            }

            try
            {
                var token = GenerateJwtToken(user);

                _logger.LogInformation("User {Email} logged in successfully as {Role}", user.Email, user.Role);

                return Ok(new
                {
                    token,
                    user = new
                    {
                        user.UserId,
                        user.FullName,
                        user.Email,
                        Role = user.Role.Trim()
                    }
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while generating JWT for user {Email}", request.Email);
                return Problem(
                    title: "Server error",
                    detail: "Internal server error during login.",
                    statusCode: StatusCodes.Status500InternalServerError
                );
            }
        }

        // ----------------------------
        // JWT GENERATOR
        private string GenerateJwtToken(User user)
        {
            _logger.LogInformation("Generating JWT token for {Email}", user.Email);

            var jwtKey = _config["Jwt:Key"];
            if (string.IsNullOrEmpty(jwtKey))
            {
                _logger.LogCritical("JWT Key missing in configuration");
                throw new InvalidOperationException("JWT Key is not configured. Please check appsettings.json.");
            }

            var jwtIssuer = _config["Jwt:Issuer"];
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
    {
        new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
        new Claim(ClaimTypes.Name, user.FullName ?? user.Email ?? $"User{user.UserId}"),
        new Claim(ClaimTypes.Email, user.Email ?? string.Empty),
        new Claim(ClaimTypes.Role, user.Role.Trim())
    };

            // If caregiver, add CaregiverId claim
            if (user.Role == "Caregiver")
            {
                var caregiver = _context.Caregivers.FirstOrDefault(c => c.UserId == user.UserId);
                if (caregiver != null)
                {
                    claims.Add(new Claim("CaregiverId", caregiver.CaregiverId.ToString()));
                }
            }

            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtIssuer, // must match Program.cs ValidAudience
                claims: claims,
                expires: DateTime.UtcNow.AddHours(1),
                signingCredentials: credentials
            );

            _logger.LogInformation("JWT token generated successfully for {Email}", user.Email);
            return new JwtSecurityTokenHandler().WriteToken(token);
        }



        [HttpPost("ChangePassword")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            // Use ClaimsPrincipalExtensions for user id
            if (!User.TryGetUserId(out var userId))
            {
                return Problem(
                    title: "Unauthorized",
                    detail: "User not logged in or invalid token.",
                    statusCode: StatusCodes.Status401Unauthorized
                );
            }

            var user = await _context.Users.FindAsync(userId);
            if (user == null) return NotFound("User not found");

            if (!user.VerifyPassword(request.CurrentPassword))
                return BadRequest("Current password is incorrect");

            user.SetPassword(request.NewPassword);
            await _context.SaveChangesAsync();

            return Ok("Password changed successfully");
        }
    }
}