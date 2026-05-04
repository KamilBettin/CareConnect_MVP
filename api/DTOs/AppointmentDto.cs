using System;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using CareConnect_MVP.Validation;

namespace CareConnect_MVP.DTOs
{
    public class AppointmentDto
    {
        public int AppointmentId { get; set; }
        public int CaregiverId { get; set; }
        public int ClientId { get; set; }

        [JsonPropertyName("dateTime")]
        public DateTime DateTime { get; set; }

        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }

        public string Task { get; set; } = string.Empty;
        public string? Location { get; set; }
        public bool UseDefaultLocation { get; set; } = true;
        public string? Comment { get; set; }

        public string? CaregiverName { get; set; }
        public string? ClientName { get; set; }
        public string? ClientAddress { get; set; }

        [JsonPropertyName("resolvedLocation")]
        public string ResolvedLocation =>
            UseDefaultLocation
                ? ClientAddress ?? "Unknown"
                : Location ?? "Unknown";
    }

    public class AppointmentCreateRequestDto
    {
        [Required]
        [Range(1, int.MaxValue)]
        public int CaregiverId { get; set; }

        [Required]
        [FutureDate(ErrorMessage = "Appointment date and time must be in the future.")]
        public DateTime DateTime { get; set; }

        [Required]
        [StringLength(200)]
        public string Task { get; set; } = string.Empty;

        public bool UseDefaultLocation { get; set; } = true;

        [StringLength(200)]
        public string? Location { get; set; }

        [StringLength(500)]
        public string? Comment { get; set; }
    }

    public class AppointmentUpdateRequestDto : AppointmentCreateRequestDto
    {
        [Required]
        [Range(1, int.MaxValue)]
        public int AppointmentId { get; set; }
    }
}
