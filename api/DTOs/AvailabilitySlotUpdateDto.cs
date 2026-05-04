using System;
using System.ComponentModel.DataAnnotations;

namespace CareConnect_MVP.DTOs
{
    public class AvailabilitySlotUpdateDto
    {
        [Required]
        [Range(1, int.MaxValue)]
        public int Id { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }
    }
}
