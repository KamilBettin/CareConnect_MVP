using System.ComponentModel.DataAnnotations;


namespace CareConnect_MVP.DTOs
{
    public class UserProfileDto
    {
        public int UserId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string? Email { get; set; }   // nullable to match types.ts
        public string Phone { get; set; } = string.Empty;
    }

    public class UpdateUserProfileRequest
    {
        [Required(ErrorMessage = "Full Name is required")]
        [StringLength(200)]
        public string FullName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Address is required")]
        [StringLength(500)]
        public string Address { get; set; } = string.Empty;

        [EmailAddress(ErrorMessage = "Invalid email address")]
        public string? Email { get; set; }   // nullable to match types.ts

        [Required(ErrorMessage = "Phone is required")]
        [Phone]
        public string Phone { get; set; } = string.Empty;

        [StringLength(200)]
        public string? EmergencyContact { get; set; }
    }
}

