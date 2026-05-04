using System;
using System.ComponentModel.DataAnnotations;

namespace CareConnect_MVP.Validation
{
    /// <summary>
    /// Ensures that a DateTime property is in the future (compared to UTC now).
    /// </summary>
    public class FutureDateAttribute : ValidationAttribute
    {
        public FutureDateAttribute()
        {
            ErrorMessage = "The date and time must be in the future.";
        }

        public override bool IsValid(object? value)
        {
            if (value is null)
            {
                // Let [Required] handle nulls
                return true;
            }

            if (value is DateTime dateTime)
            {
                return dateTime > DateTime.UtcNow;
            }

            return false; // Invalid type
        }
    }
}
