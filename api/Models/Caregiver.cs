using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CareConnect_MVP.Models
{
    public class Caregiver
    {
        [Key]
        public int CaregiverId { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        [ForeignKey("UserId")]
        public User User { get; set; } = null!;

        [MaxLength(100)]
        public string Specialty { get; set; } = string.Empty;

        public bool IsAvailable { get; set; } = true;

        public ICollection<Availability> AvailabilitySlots { get; set; } = new List<Availability>();
        public ICollection<Appointment> CaregiverAppointments { get; set; } = new List<Appointment>();
    }

}
