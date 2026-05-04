using Microsoft.EntityFrameworkCore;
using CareConnect_MVP.Models;
using CareConnect_MVP.Data;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Linq;
using System;

namespace CareConnect_MVP.DAL
{
    public class AppointmentRepository : IAppointmentRepository
    {
        private readonly CareConnectContext _context;
        private readonly ILogger<AppointmentRepository> _logger;

        public AppointmentRepository(CareConnectContext context, ILogger<AppointmentRepository> logger)
        {
            _context = context;
            _logger = logger;
        }

        // Validate caregiver and client existence
        private async Task<(bool IsValid, string ErrorMessage)> ValidateAppointmentUsersAsync(Appointment appointment)
        {
            var caregiver = await _context.Caregivers
                .Include(c => c.User)
                .FirstOrDefaultAsync(c => c.CaregiverId == appointment.CaregiverId);

            var client = await _context.Users
                .FirstOrDefaultAsync(u => u.UserId == appointment.ClientId && u.Role.ToLower() == "client");

            if (caregiver == null)
            {
                return (false, $"Caregiver with ID {appointment.CaregiverId} does not exist.");
            }

            if (client == null)
            {
                return (false, $"Client with ID {appointment.ClientId} does not exist or is not a client.");
            }

            return (true, string.Empty);
        }

        public async Task<IEnumerable<Appointment>> GetAllAsync()
        {
            return await _context.Appointments
                .Include(a => a.Client)
                .Include(a => a.Caregiver)
                .ToListAsync();
        }

        public async Task<IEnumerable<Appointment>> GetUpcomingAppointmentsAsync(int clientId, int count)
        {
            return await _context.Appointments
                .Where(a => a.ClientId == clientId && a.DateTime >= DateTime.Now)
                .OrderBy(a => a.DateTime)
                .Take(count)
                .Include(a => a.Client)
                .Include(a => a.Caregiver)
                .ToListAsync();
        }

        public async Task<IEnumerable<Appointment>> GetAppointmentsByUserIdAsync(int clientId)
        {
            return await _context.Appointments
                .Include(a => a.Caregiver)
                .ThenInclude(c => c!.User) //suppress CS8062 warning: confirmed that every caregiver has a linked user
                .Where(a => a.ClientId == clientId)
                .OrderBy(a => a.DateTime)
                .ToListAsync();
        }


        public async Task<IEnumerable<Appointment>> GetByCaregiverIdAsync(int caregiverId)
        {
            return await _context.Appointments
                .Where(a => a.CaregiverId == caregiverId)
                .OrderBy(a => a.DateTime)
                .Include(a => a.Client)
                .Include(a => a.Caregiver)
                .ToListAsync();
        }

        public async Task<IEnumerable<User>> GetCaregiversAsync()
        {
            return await _context.Caregivers
                .Include(c => c.User)
                .Where(c => c.User != null)
                .Select(c => c.User!)
                .ToListAsync();
        }

        public async Task<Appointment> GetByIdAsync(int id)
        {
            var appointment = await _context.Appointments
                .Include(a => a.Client)
                .Include(a => a.Caregiver)
                .FirstOrDefaultAsync(a => a.AppointmentId == id);

            if (appointment == null)
            {
                _logger.LogWarning("Appointment with ID {AppointmentId} not found", id);
                throw new KeyNotFoundException($"Appointment with ID {id} not found.");
            }
            return appointment;
        }

        public async Task AddAsync(Appointment appointment)
        {
            var (isValid, errorMessage) = await ValidateAppointmentUsersAsync(appointment);

            if (!isValid)
            {
                _logger.LogWarning("Validation failed: {ErrorMessage}", errorMessage);
                throw new InvalidOperationException(errorMessage);
            }

            await _context.Appointments.AddAsync(appointment);
            await _context.SaveChangesAsync();

            _logger.LogInformation("Appointment created: ClientId={ClientId}, CaregiverId={CaregiverId}, DateTime={DateTime}",
            appointment.ClientId, appointment.CaregiverId, appointment.DateTime);
        }

        public async Task UpdateAsync(Appointment appointment)
        {
            // Load tracked entity
            var existing = await _context.Appointments
                .Include(a => a.Caregiver)
                .FirstOrDefaultAsync(a => a.AppointmentId == appointment.AppointmentId);

            if (existing == null)
            {
                _logger.LogWarning("Appointment with ID {AppointmentId} not found for update.", appointment.AppointmentId);
                throw new KeyNotFoundException($"Appointment with ID {appointment.AppointmentId} not found.");
            }

            // Validate caregiver exists (only by FK)
            var caregiver = await _context.Caregivers
                .Include(c => c.User)
                .FirstOrDefaultAsync(c => c.CaregiverId == appointment.CaregiverId);

            if (caregiver == null || caregiver.User == null)
            {
                _logger.LogWarning("Validation failed: Caregiver with ID {CaregiverId} does not exist or has no linked user.", appointment.CaregiverId);
                throw new InvalidOperationException($"Caregiver with ID {appointment.CaregiverId} does not exist.");
            }

            // Validate client from Users table
            var client = await _context.Users.FirstOrDefaultAsync(u => u.UserId == appointment.ClientId && u.Role == "Client");
            if (client == null)
            {
                _logger.LogWarning("Validation failed: Client with ID {ClientId} does not exist or is not a client.", appointment.ClientId);
                throw new InvalidOperationException($"Client with ID {appointment.ClientId} does not exist or is not a client.");
            }

            _logger.LogInformation("Repository: Updating appointment for ClientId={ClientId}, CaregiverId={CaregiverId}, DateTime={DateTime}, Task={Task}",
                appointment.ClientId, appointment.CaregiverId, appointment.DateTime, appointment.Task);

            // Copy only scalar/editable properties to the tracked entity
            existing.DateTime = appointment.DateTime;
            existing.Task = appointment.Task;
            existing.Comment = appointment.Comment;
            existing.CaregiverId = appointment.CaregiverId;
            existing.ClientId = appointment.ClientId;
            existing.Location = appointment.Location;
            existing.UseDefaultLocation = appointment.UseDefaultLocation;

            // Do NOT replace existing.Caregiver navigation property here; saving the FK will allow it to be loaded by queries that include it.
            await _context.SaveChangesAsync();    


            _logger.LogInformation("Repository: Appointment updated successfully");
        }

        public async Task DeleteAsync(int id)
        {
            var appointment = await GetByIdAsync(id);
            if (appointment != null)
            {
            _context.Appointments.Remove(appointment);
            await _context.SaveChangesAsync();
            _logger.LogInformation("Appointment deleted: AppointmentId={AppointmentId}", id);
            }
        }

        public async Task<IEnumerable<Appointment>> GetAppointmentsInRangeAsync(int caregiverId, DateTime start, DateTime end)
        {
            return await _context.Appointments
                .Where(a => a.CaregiverId == caregiverId && a.DateTime >= start && a.DateTime <= end)
                .OrderBy(a => a.DateTime)
                .Include(a => a.Client)
                .Include(a => a.Caregiver)
                .ToListAsync();
        }
    }
}