namespace CareConnect_MVP.DTOs
{
    public class RegisterRequest
    {
        public required string FullName { get; set; }
        public required string Email { get; set; }
        public required string Phone { get; set; }
        public required string Role { get; set; }
        public required string Address { get; set; }
        public string? Specialty { get; set; }
        public bool? IsAvailable { get; set; }
        public string? EmergencyContact { get; set; }
        public required string Password { get; set; }
        public required string PasswordConfirm { get; set; }
    }

    public class LoginRequest
    {
        public required string Email { get; set; }
        public required string Password { get; set; }
    }
}