using CareConnect_MVP.Models;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CareConnect_MVP.DAL
{
    public interface IUserRepository
    {
        Task<IEnumerable<User>> GetCaregiversAsync();
        Task<IEnumerable<User>> GetClientsAsync();
        Task<User?> GetByIdAsync(int userId);
        Task UpdateAsync(User user);
        Task DeleteAsync(int userId);
        Task<User?> GetByEmailAsync(string email);
        Task<User?> GetByPhoneAsync(string phone);

    }
}
