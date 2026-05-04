namespace CareConnect_MVP.DTOs
{
    public class CaregiverDto
    {
        public int CaregiverId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? Email { get; set; }
    }
}
