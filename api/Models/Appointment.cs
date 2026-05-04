using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using CareConnect_MVP.Validation;

namespace CareConnect_MVP.Models
{
    public class Appointment
    {
        [Key]
        public int AppointmentId { get; set; }

        // Foreign keys
        [Required]
        public int CaregiverId { get; set; }   // FK -> Caregivers.CaregiverId

        [Required]
        public int ClientId { get; set; }      // FK -> Users.UserId (role = Client)


        // Core fields
        [Required(ErrorMessage = "Please select date and time")]
        [FutureDate(ErrorMessage = "Appointment date and time must be in the future")]
        public DateTime DateTime { get; set; } 

        [Required]
        public DateTime CreatedAt { get; set; }

        [Required, StringLength(200)]
        public string Task { get; set; } = string.Empty;


        [StringLength(200)]
        public string? Location { get; set; }
        public bool UseDefaultLocation { get; set; } // Indicates if the default client address is used

        [StringLength(500)]
        public string? Comment { get; set; }

        // Navigation properties

        // Navigation to Caregiver entity (Caregivers table)
        [ForeignKey(nameof(CaregiverId))]
        public Caregiver? Caregiver { get; set; } // To indicate an appointment always has a Caregiver

        // Navigation to Client user (Users table)
        [ForeignKey(nameof(ClientId))]
        public User? Client { get; set; }

    }
}
