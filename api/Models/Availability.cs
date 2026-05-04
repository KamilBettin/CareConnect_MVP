using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CareConnect_MVP.Models
{
    public class Availability
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [Display(Name = "Caregiver ID")]
        public int? CaregiverId { get; set; } // made foreign key nullable

        [Required]
        [Display(Name = "Start Time")]
        [DataType(DataType.DateTime)]
        public DateTime StartTime { get; set; }

        [Required]
        [Display(Name = "End Time")]
        [DataType(DataType.DateTime)]
        public DateTime EndTime { get; set; }

        // Optional notes or tags for future use
        [MaxLength(250)]
        public string? Notes { get; set; }

        [ForeignKey("CaregiverId")]
        public Caregiver? Caregiver { get; set; }
    }
}
