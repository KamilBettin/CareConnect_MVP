using CareConnect_MVP.Models;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CareConnect_MVP.DAL
{
    public interface IAvailabilityRepository
    {
        Task<IEnumerable<Availability>> GetByCaregiverIdAsync(int caregiverId);
        Task<IEnumerable<Availability>> GetAvailabilityInRangeAsync(int caregiverId, DateTime start, DateTime end);
        Task<bool> IsAvailableAsync(int caregiverId, DateTime start, DateTime end);
        Task AddAsync(Availability availability);
        Task UpdateAsync(Availability availability);
        Task DeleteAsync(int id);

        // New method
        Task<IEnumerable<Caregiver>> GetAvailableCaregiversAsync(DateTime start, DateTime end);
    }
}
