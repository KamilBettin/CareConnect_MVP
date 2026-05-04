using CareConnect_MVP.Models;
using CareConnect_MVP.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace CareConnect_MVP.DAL
{
    public class AvailabilityRepository : IAvailabilityRepository
    {
        private readonly CareConnectContext _context;

        public AvailabilityRepository(CareConnectContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Availability>> GetByCaregiverIdAsync(int caregiverId)
        {
            return await _context.Availabilities
                .Where(a => a.CaregiverId == caregiverId)
                .OrderBy(a => a.StartTime)
                .ToListAsync();
        }

        public async Task<IEnumerable<Availability>> GetAvailabilityInRangeAsync(int caregiverId, DateTime start, DateTime end)
        {
            return await _context.Availabilities
                .Where(a => a.CaregiverId == caregiverId &&
                            a.StartTime <= end &&
                            a.EndTime >= start)
                .OrderBy(a => a.StartTime)
                .ToListAsync();
        }

        public async Task<bool> IsAvailableAsync(int caregiverId, DateTime start, DateTime end)
        {
            Console.WriteLine($"Checking availability: CaregiverId={caregiverId}, Start={start}, End={end}");

            var matchingSlots = await _context.Availabilities
                .Where(a => a.CaregiverId == caregiverId)
                .ToListAsync();

            foreach (var slot in matchingSlots)
            {
                Console.WriteLine($"Slot: {slot.StartTime} – {slot.EndTime}");
            }

            //  Check if any slot fully contains the requested time range
            return await _context.Availabilities.AnyAsync(a =>
                a.CaregiverId == caregiverId &&
                a.StartTime <= start &&
                a.EndTime >= end);
        }

        public async Task<IEnumerable<Caregiver>> GetAvailableCaregiversAsync(DateTime start, DateTime end)
        {
            return await _context.Caregivers
                .Include(c => c.User)
                .Where(c => _context.Availabilities.Any(a =>
                    a.CaregiverId == c.CaregiverId &&
                    a.StartTime <= start &&
                    a.EndTime >= end))
                .ToListAsync();
        }




        public async Task AddAsync(Availability availability)
        {
            await _context.Availabilities.AddAsync(availability);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateAsync(Availability availability)
        {
            _context.Availabilities.Update(availability);
            await _context.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id)
        {
            var availability = await _context.Availabilities.FindAsync(id);
            if (availability != null)
            {
                _context.Availabilities.Remove(availability);
                await _context.SaveChangesAsync();
            }
        }
    }
}