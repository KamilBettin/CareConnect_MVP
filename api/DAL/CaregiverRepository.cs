using CareConnect_MVP.Data;
using CareConnect_MVP.Models;
using Microsoft.EntityFrameworkCore;

namespace CareConnect_MVP.DAL
{
    public class CaregiverRepository : ICaregiverRepository
    {
        private readonly CareConnectContext _context;
        public CaregiverRepository(CareConnectContext context) => _context = context;

        public async Task<Caregiver?> GetByUserIdAsync(int userId) =>
            await _context.Caregivers.Include(c => c.User)
                .FirstOrDefaultAsync(c => c.UserId == userId);

        public async Task<Caregiver?> GetByIdAsync(int caregiverId) =>
            await _context.Caregivers.Include(c => c.User)
                .FirstOrDefaultAsync(c => c.CaregiverId == caregiverId);

        public async Task<IEnumerable<Caregiver>> GetAllAsync() =>
            await _context.Caregivers.Include(c => c.User).ToListAsync();
    }
}
