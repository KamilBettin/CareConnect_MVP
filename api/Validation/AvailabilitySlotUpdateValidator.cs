using FluentValidation;
using CareConnect_MVP.DTOs;

namespace CareConnect_MVP.Validation
{
    public class AvailabilitySlotUpdateValidator : AbstractValidator<AvailabilitySlotUpdateDto>
    {
        public AvailabilitySlotUpdateValidator()
        {
            RuleFor(x => x.Id).GreaterThan(0);
            RuleFor(x => x.StartTime)
                .GreaterThan(DateTime.UtcNow)
                .WithMessage("Start time must be in the future.");
            RuleFor(x => x.EndTime)
                .GreaterThan(DateTime.UtcNow)
                .WithMessage("End time must be in the future.");
            RuleFor(x => x)
                .Must(x => x.EndTime > x.StartTime)
                .WithMessage("End time must be after start time.");
            RuleFor(x => x.Notes).MaximumLength(500);
        }
    }
}
