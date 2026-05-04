using Microsoft.AspNetCore.Mvc;
using CareConnect_MVP.DTOs;

namespace CareConnect_MVP.Validation
{
    public static class ValidationExtensions
    {
        public static IActionResult ToBadRequest(this ControllerBase controller, string message)
        {
            return controller.BadRequest(new ApiErrorShape
            {
                Title = "Validation Error",
                Message = message,
                Detail = message
            });
        }
    }
}
