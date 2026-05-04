using CareConnect_MVP.Models;

namespace CareConnect_MVP.DAL
{
    public interface ICaregiverRepository
    {
        Task<Caregiver?> GetByUserIdAsync(int userId);
        Task<Caregiver?> GetByIdAsync(int caregiverId);
        Task<IEnumerable<Caregiver>> GetAllAsync();
    }
}
