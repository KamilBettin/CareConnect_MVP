using System.ComponentModel.DataAnnotations;

namespace CareConnect_MVP.DTOs
{

public class ChangePasswordRequest
{
        public string CurrentPassword { get; set; } = string.Empty;
        public string NewPassword { get; set; } = string.Empty;
    }

}