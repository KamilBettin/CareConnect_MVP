using FluentValidation;
using CareConnect_MVP.DTOs;

namespace CareConnect_MVP.Validation
{
    public class AppointmentCreateRequestValidator : AbstractValidator<AppointmentCreateRequestDto>
    {
        public AppointmentCreateRequestValidator()
        {
            RuleFor(x => x.CaregiverId).GreaterThan(0);
            RuleFor(x => x.DateTime)
                .GreaterThan(DateTime.UtcNow)
                .WithMessage("Appointment date and time must be in the future.");
            RuleFor(x => x.Task).NotEmpty().MaximumLength(200);
            RuleFor(x => x.Location).MaximumLength(200);
            RuleFor(x => x.Comment).MaximumLength(500);
        }
    }
}
