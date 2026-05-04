using CareConnect_MVP.DAL;
using CareConnect_MVP.Data;
using CareConnect_MVP.DTOs;
using CareConnect_MVP.Models;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace CareConnect_MVP.Services
{
    public class CaregiverService : ICaregiverService
    {
        private readonly ICaregiverRepository _caregiverRepo;
        private readonly IAvailabilityRepository _availabilityRepo;
        private readonly CareConnectContext _context;

        public CaregiverService(ICaregiverRepository caregiverRepo,
                                IAvailabilityRepository availabilityRepo,
                                CareConnectContext context)
        {
            _caregiverRepo = caregiverRepo;
            _availabilityRepo = availabilityRepo;
            _context = context;
        }

        // Dashboard
        public async Task<object?> GetDashboardAsync(int userId, string? task)
        {
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null) return null;

            var appointmentsQuery = _context.Appointments
                .Include(a => a.Client)
                .Include(a => a.Caregiver!).ThenInclude(c => c.User!)
                .Where(a => a.CaregiverId == caregiver.CaregiverId && a.DateTime >= DateTime.UtcNow);

            if (!string.IsNullOrWhiteSpace(task))
            {
                var trimmedTask = task.Trim().ToLower();
                appointmentsQuery = appointmentsQuery.Where(a => a.Task.ToLower().Contains(trimmedTask));
            }

            var upcomingAppointments = await appointmentsQuery
                .OrderBy(a => a.DateTime)
                .Select(a => new AppointmentDto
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
                    CaregiverName = a.Caregiver!.User!.FullName,
                    ClientName = a.Client!.FullName,
                    ClientAddress = a.Client!.Address
                })
                .ToListAsync();

            var availability = await _availabilityRepo.GetByCaregiverIdAsync(caregiver.CaregiverId);
            var dtoSlots = availability.Select(a => new AvailabilityDto
            {
                Id = a.Id,
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                Notes = a.Notes
            }).ToList();

            return new
            {
                caregiver = new CaregiverDto
                {
                    CaregiverId = caregiver.CaregiverId,
                    FullName = caregiver.User?.FullName ?? "Unknown",
                    Email = caregiver.User?.Email
                },
                upcomingAppointments,
                availabilitySlots = dtoSlots,
                statusMessage = "Dashboard loaded successfully"
            };
        }
        // Availability
        public async Task<IEnumerable<AvailabilityDto>?> GetAvailabilityAsync(int userId)
        {
            // Find caregiver by userId
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null) return null;

            // Midnight of the current day (00:00)
            var today = DateTime.Today;

            // Get all slots for this caregiver
            var slots = await _availabilityRepo.GetByCaregiverIdAsync(caregiver.CaregiverId);

            // Filter: only slots starting today or later
            var upcomingSlots = slots
                .Where(a => a.StartTime.Date >= today)
                .OrderBy(a => a.StartTime);

            // Map to DTOs
            return upcomingSlots.Select(a => new AvailabilityDto
            {
                Id = a.Id,
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                Notes = a.Notes
            });
        }



        public async Task<AvailabilityDto?> GetAvailabilityByIdAsync(int userId, int slotId)
        {
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null) return null;

            var existing = await _context.Availabilities
                .FirstOrDefaultAsync(a => a.Id == slotId && a.CaregiverId == caregiver.CaregiverId);

            if (existing == null) return null;

            return new AvailabilityDto
            {
                Id = existing.Id,
                StartTime = existing.StartTime,
                EndTime = existing.EndTime,
                Notes = existing.Notes
            };
        }

        public async Task<AvailabilityDto?> AddAvailabilityAsync(int userId, AvailabilitySlotCreateDto model)
        {
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null)
                throw new InvalidOperationException("Caregiver not found.");

            if (model.StartTime >= model.EndTime)
                throw new InvalidOperationException("Start time must be before end time.");

            // Rule 1: No slots in the past
            if (model.StartTime.Date < DateTime.Today)
                throw new InvalidOperationException("Slots can only be added for today or future dates. Please select a valid date.");

            var cleanStart = model.StartTime.AddSeconds(-model.StartTime.Second).AddMilliseconds(-model.StartTime.Millisecond);
            var cleanEnd = model.EndTime.AddSeconds(-model.EndTime.Second).AddMilliseconds(-model.EndTime.Millisecond);

            // Rule 2: Prevent overlaps
            bool overlaps = await _context.Availabilities.AnyAsync(a =>
                a.CaregiverId == caregiver.CaregiverId &&
                cleanStart < a.EndTime &&
                cleanEnd > a.StartTime);

            if (overlaps)
                throw new InvalidOperationException("This slot overlaps with an existing availability. Please choose a different time.");

            var availability = new Availability
            {
                CaregiverId = caregiver.CaregiverId,
                StartTime = cleanStart,
                EndTime = cleanEnd,
                Notes = model.Notes
            };

            await _availabilityRepo.AddAsync(availability);

            return new AvailabilityDto
            {
                Id = availability.Id,
                StartTime = availability.StartTime,
                EndTime = availability.EndTime,
                Notes = availability.Notes
            };
        }



        public async Task<bool> UpdateAvailabilityAsync(int userId, int slotId, AvailabilitySlotUpdateDto model)
        {
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null) return false;

            var existing = await _context.Availabilities
                .FirstOrDefaultAsync(a => a.Id == slotId && a.CaregiverId == caregiver.CaregiverId);

            if (existing == null) return false;

            // Validation: start must be before end
            if (model.StartTime >= model.EndTime)
                throw new InvalidOperationException("Start time must be earlier than end time.");

            // Validation: exact duplicate slot (same start and end as existing)
            if (existing.StartTime == model.StartTime && existing.EndTime == model.EndTime)
                throw new InvalidOperationException("The exact slot already exists. Please choose a different time range.");

            // Validation: overlapping with another slot for this caregiver
            bool overlaps = await _context.Availabilities.AnyAsync(a =>
                a.CaregiverId == caregiver.CaregiverId &&
                a.Id != slotId &&
                a.StartTime < model.EndTime &&
                model.StartTime < a.EndTime);

            if (overlaps)
                throw new InvalidOperationException("You have an overlapping slot. Please choose another time range.");

            // Validation: expired slot (today but already passed)
            if (model.StartTime.Date == DateTime.Today && model.EndTime < DateTime.Now)
                throw new InvalidOperationException("You cannot change the slot to an earlier point of time today because it is already expired.");

            //  If valid, update
            existing.StartTime = model.StartTime;
            existing.EndTime = model.EndTime;
            existing.Notes = model.Notes;

            await _context.SaveChangesAsync();
            return true;
        }



        public async Task<AvailabilityDto?> DeleteAvailabilityAsync(int userId, ClaimsPrincipal user, int slotId)
        {
            var role = user.FindFirst(ClaimTypes.Role)?.Value;
            if (string.IsNullOrEmpty(role)) return null;

            Availability? slot = null;

            if (role == "Admin")
            {
                slot = await _context.Availabilities.FirstOrDefaultAsync(a => a.Id == slotId);
            }
            else if (role == "Caregiver")
            {
                var caregiverIdClaim = user.FindFirst("CaregiverId")?.Value;
                if (string.IsNullOrEmpty(caregiverIdClaim)) return null;

                var caregiverId = int.Parse(caregiverIdClaim);
                slot = await _context.Availabilities.FirstOrDefaultAsync(a => a.Id == slotId && a.CaregiverId == caregiverId);
            }
            else
            {
                return null;
            }

            if (slot == null) return null;

            await _availabilityRepo.DeleteAsync(slotId);

            return new AvailabilityDto
            {
                Id = slot.Id,
                StartTime = slot.StartTime,
                EndTime = slot.EndTime,
                Notes = slot.Notes
            };
        }
        // Calendar
        public async Task<CaregiverCalendarDto?> GetCalendarAsync(int userId)
        {
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null) return null;

            var availabilitySlots = (await _availabilityRepo.GetByCaregiverIdAsync(caregiver.CaregiverId))
                .OrderBy(s => s.StartTime)
                .Select(s => new AvailabilityDto
                {
                    Id = s.Id,
                    StartTime = s.StartTime,
                    EndTime = s.EndTime,
                    Notes = s.Notes
                })
                .ToList();

            var caregiverName = caregiver.User?.FullName ?? "Unknown";

            var rawAppointments = await _context.Appointments
                .Where(a => a.CaregiverId == caregiver.CaregiverId)
                .Include(a => a.Client)
                .OrderBy(a => a.DateTime)
                .ToListAsync();

            var appointments = rawAppointments.Select(a => new AppointmentDto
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
                CaregiverName = caregiverName,
                ClientName = a.Client?.FullName ?? "Unknown",
                ClientAddress = a.Client?.Address
            }).ToList();

            return new CaregiverCalendarDto
            {
                CaregiverId = caregiver.CaregiverId,
                CaregiverName = caregiverName,
                AvailabilitySlots = availabilitySlots,
                Appointments = appointments
            };
        }

        public async Task<UserProfileDto?> GetProfileAsync(int userId)
        {
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null) return null;

            var user = await _context.Users.FirstOrDefaultAsync(u => u.UserId == caregiver.UserId);
            if (user == null) return null;

            return new UserProfileDto
            {
                UserId = user.UserId,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                Address = user.Address
            };
        }

        public async Task<bool> UpdateProfileAsync(int userId, UpdateUserProfileRequest updated)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return false;

            // Update fields
            user.FullName = updated.FullName;
            user.Address = updated.Address;
            user.Email = updated.Email;
            user.Phone = updated.Phone;
            user.EmergencyContact = updated.EmergencyContact;

            await _context.SaveChangesAsync();
            return true;
        }



        // Appointment details
        public async Task<AppointmentDto?> GetAppointmentDetailsAsync(int userId, int appointmentId)
        {
            var caregiver = await _caregiverRepo.GetByUserIdAsync(userId);
            if (caregiver == null) return null;

            var appointment = await _context.Appointments
                .Include(a => a.Client)
                .Include(a => a.Caregiver).ThenInclude(c => c!.User)
                .FirstOrDefaultAsync(a => a.AppointmentId == appointmentId);

            if (appointment == null || appointment.CaregiverId != caregiver.CaregiverId)
                return null;

            return new AppointmentDto
            {
                AppointmentId = appointment.AppointmentId,
                CaregiverId = appointment.CaregiverId,
                ClientId = appointment.ClientId,
                DateTime = appointment.DateTime,
                CreatedAt = appointment.CreatedAt,
                Task = appointment.Task,
                Location = appointment.Location,
                UseDefaultLocation = appointment.UseDefaultLocation,
                Comment = appointment.Comment,
                CaregiverName = appointment.Caregiver?.User?.FullName ?? "Unknown",
                ClientName = appointment.Client?.FullName ?? "Unknown",
                ClientAddress = appointment.Client?.Address
            };
        }



    }
}


