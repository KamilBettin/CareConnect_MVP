using CareConnect_MVP.Models;
using CareConnect_MVP.Data;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace CareConnect_MVP.DAL
{
    public class UserRepository : IUserRepository
    {
        private readonly CareConnectContext _context;
        private readonly ILogger<UserRepository> _logger;

        public UserRepository(CareConnectContext context, ILogger<UserRepository> logger)
        {
            _context = context;
            _logger = logger;
        }

        // Get all users with role "Caregiver"
        public async Task<IEnumerable<User>> GetCaregiversAsync()
        {
            return await _context.Users
                .Include(u => u.Caregiver)
                .Where(u => u.Role == "Caregiver")
                .OrderBy(u => u.FullName)
                .ToListAsync();
        }

        // Get all users with role "Client"
        public async Task<IEnumerable<User>> GetClientsAsync()
        {
            return await _context.Users
                .Where(u => u.Role == "Client")
                .OrderBy(u => u.FullName)
                .ToListAsync();
        }


        // Get user by ID
        public async Task<User?> GetByIdAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                _logger.LogWarning("User with ID {UserId} not found", userId);
            }
            return user;
        }

        // Update user
        public async Task UpdateAsync(User user)
        {
            if (user == null || string.IsNullOrWhiteSpace(user.Role))
            {
                _logger.LogWarning("Invalid user data provided for update");
                throw new ArgumentException("Invalid user data");
            }

            _context.Users.Update(user);
            await _context.SaveChangesAsync();
            _logger.LogInformation("User updated: UserId={UserId}", user.UserId);
        }

         // Delete user by ID
        public async Task DeleteAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                _logger.LogWarning("User with ID {UserId} not found for deletion", userId);
                throw new KeyNotFoundException($"User with ID {userId} not found.");
            }
            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
            _logger.LogInformation("User deleted: UserId={UserId}", userId);
        }

        public async Task<User?> GetByEmailAsync(string email) =>
    await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

        public async Task<User?> GetByPhoneAsync(string phone) =>
            await _context.Users.FirstOrDefaultAsync(u => u.Phone == phone);
    }
}
