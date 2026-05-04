namespace CareConnect_MVP.DTOs
{
    public class CaregiverDashboardDataDto
    {
        public CaregiverDto Caregiver { get; set; } = new CaregiverDto();
        public List<AppointmentDto> UpcomingAppointments { get; set; } = new();
        public List<AvailabilityDto> AvailabilitySlots { get; set; } = new();
        public string? StatusMessage { get; set; }
    }
}
