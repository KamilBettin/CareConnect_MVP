using CareConnect_MVP.Models;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CareConnect_MVP.DAL
{
    public interface IAppointmentRepository
    {
        Task<IEnumerable<Appointment>> GetAllAsync();
        Task<IEnumerable<Appointment>> GetUpcomingAppointmentsAsync(int userId, int count);
        Task<IEnumerable<Appointment>> GetAppointmentsByUserIdAsync(int userId);
        Task<IEnumerable<Appointment>> GetByCaregiverIdAsync(int caregiverId);
        Task<IEnumerable<User>> GetCaregiversAsync();


        Task<Appointment> GetByIdAsync(int id);
        Task AddAsync(Appointment appointment);
        Task UpdateAsync(Appointment appointment);
        Task DeleteAsync(int id);
    }
}
