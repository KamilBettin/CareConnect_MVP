using System.Threading.Tasks;
using CareConnect_MVP.DAL;
using CareConnect_MVP.Models;
using CareConnect_MVP.DTOs;
using System.Text.RegularExpressions;


namespace CareConnect_MVP.Services
{
// Interface
public interface IUserProfileService
    {
        Task<UserProfileDto?> GetAsync(int userId);
        Task<(UserProfileDto? dto, string? error)> UpdateAsync(int userId, UpdateUserProfileRequest request);
    }

    // Implementation
    public class UserProfileService : IUserProfileService
    {
        private readonly IUserRepository _users;

        public UserProfileService(IUserRepository users)
        {
            _users = users;
        }

        public async Task<UserProfileDto?> GetAsync(int userId)
        {
            var u = await _users.GetByIdAsync(userId);
            if (u == null) return null;
            return Map(u);
        }

        public async Task<(UserProfileDto? dto, string? error)> UpdateAsync(int userId, UpdateUserProfileRequest req)
        {
            var u = await _users.GetByIdAsync(userId);
            if (u == null) return (null, "User not found.");

            // Walidacja email
            if (!string.IsNullOrWhiteSpace(req.Email))
            {
                var email = req.Email.Trim();
                if (!Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
                    return (null, "Invalid email format.");

                var existingEmailUser = await _users.GetByEmailAsync(email);
                if (existingEmailUser != null && existingEmailUser.UserId != userId)
                    return (null, "Email already in use by another user.");

                u.Email = email;
            }

            // Walidacja telefonu
            if (!string.IsNullOrWhiteSpace(req.Phone))
            {
                var phone = req.Phone.Trim();
                if (!Regex.IsMatch(phone, @"^[\d\s\+\-\(\)]{7,15}$"))
                    return (null, "Invalid phone number format.");

                var existingPhoneUser = await _users.GetByPhoneAsync(phone);
                if (existingPhoneUser != null && existingPhoneUser.UserId != userId)
                    return (null, "Phone number already in use by another user.");

                u.Phone = phone;
            }

            u.FullName = req.FullName?.Trim() ?? u.FullName;
            u.Address = req.Address?.Trim() ?? u.Address;

            await _users.UpdateAsync(u);
            return (Map(u), null);
        }

        private static UserProfileDto Map(User u) => new UserProfileDto
        {
            UserId = u.UserId,
            FullName = u.FullName ?? string.Empty,
            Address = u.Address ?? string.Empty,
            Email = u.Email ?? string.Empty,
            Phone = u.Phone ?? string.Empty
        };
    }
}