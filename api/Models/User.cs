using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text;

namespace CareConnect_MVP.Models
{
    public class User
    {
        [Key]
        public int UserId { get; set; } 

        [StringLength(100)]
        public string FullName { get; set; } = string.Empty;

        [StringLength(200)]
        public string Address { get; set; } = string.Empty;

        [EmailAddress]
        public string? Email { get; set; }

        [Phone]
        public string Phone { get; set; } = string.Empty;

        [Required]
        [RegularExpression("Client|Caregiver|Admin", ErrorMessage = "Role must be Client, Caregiver or Admin")]
        public string Role { get; set; } = string.Empty;

        public string? EmergencyContact { get; set; }

        [NotMapped]
        public string? Password { get; set; }

        public string PasswordHash { get; set; } = string.Empty;

        public string PasswordSalt { get; set; } = string.Empty;

        public Caregiver? Caregiver { get; set; } // lagt inn Caregiver

        [InverseProperty("Client")]
        public ICollection<Appointment> ClientAppointments { get; set; } = new List<Appointment>();

        public void SetPassword(string plainPassword)
        {
            // generating a new salt
            byte[] saltBytes = new byte[16];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(saltBytes);
            }
            PasswordSalt = Convert.ToBase64String(saltBytes);

            // combining password and salt
            var combinedPassword = plainPassword + PasswordSalt;

            using var sha256 = SHA256.Create();
            var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(combinedPassword));
            PasswordHash = Convert.ToBase64String(bytes);
        }

        public bool VerifyPassword(string plainPassword)
        {
            if (string.IsNullOrEmpty(PasswordSalt))
                return false;

            var combinedPassword = plainPassword + PasswordSalt;
            using var sha256 = SHA256.Create();
            var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(combinedPassword));
            var hash = Convert.ToBase64String(bytes);
            return hash == PasswordHash;
        }
    }
}
