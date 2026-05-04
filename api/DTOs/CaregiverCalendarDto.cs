namespace CareConnect_MVP.DTOs
{
    public class CaregiverCalendarDto
    {
        public int CaregiverId { get; set; }
        public string CaregiverName { get; set; } = string.Empty;
        public List<AvailabilityDto> AvailabilitySlots { get; set; } = new();
        public List<AppointmentDto> Appointments { get; set; } = new();
    }
}
