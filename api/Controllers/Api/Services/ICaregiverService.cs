using CareConnect_MVP.DTOs;
using System.Security.Claims;

namespace CareConnect_MVP.Services
{
    public interface ICaregiverService
    {
        Task<object?> GetDashboardAsync(int userId, string? task);
        Task<IEnumerable<AvailabilityDto>?> GetAvailabilityAsync(int userId);
        Task<AvailabilityDto?> GetAvailabilityByIdAsync(int userId, int slotId);
        Task<AvailabilityDto?> AddAvailabilityAsync(int userId, AvailabilitySlotCreateDto model);
        Task<bool> UpdateAvailabilityAsync(int userId, int slotId, AvailabilitySlotUpdateDto model);
        Task<AvailabilityDto?> DeleteAvailabilityAsync(int userId, ClaimsPrincipal user, int slotId);
        Task<CaregiverCalendarDto?> GetCalendarAsync(int userId);
        Task<AppointmentDto?> GetAppointmentDetailsAsync(int userId, int appointmentId);
        Task<UserProfileDto?> GetProfileAsync(int userId);
        Task<bool> UpdateProfileAsync(int userId, UpdateUserProfileRequest updated);
    }
}
