using System;
using System.Text.Json.Serialization;

namespace CareConnect_MVP.DTOs
{
    public class AvailabilityDto
    {
        public int Id { get; set; }

        [JsonPropertyName("startTime")]
        public DateTime StartTime { get; set; }

        [JsonPropertyName("endTime")]
        public DateTime EndTime { get; set; }

        public string? Notes { get; set; }
    }
}
