using System;
using System.ComponentModel.DataAnnotations;

namespace CareConnect_MVP.DTOs
{
    public class AvailabilitySlotCreateDto
    {
        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }
    }
}
