using Allez.Application.Common;
using Allez.Domain.Logs;
using FluentValidation;

namespace Allez.Application.Logs;

public sealed class SessionDataValidator : AbstractValidator<SessionData>
{
    public SessionDataValidator()
    {
        RuleFor(x => x.LocalDate).ValidDate();
        RuleFor(x => x.DurationMinutes).InclusiveBetween(1, 24 * 60);
        RuleFor(x => x.Notes).MaximumLength(2000);
    }
}

public sealed class ClimbDataValidator : AbstractValidator<ClimbData>
{
    public ClimbDataValidator()
    {
        RuleFor(x => x.SessionId).NotEmpty();
        RuleFor(x => x.Grade).ValidGrade();
        RuleFor(x => x.Color).MaximumLength(30);
        RuleFor(x => x.Attempts).InclusiveBetween(1, 1000);
        // A redpoint may also take one attempt: the earlier ones can be in a past session.
        RuleFor(x => x.Attempts).Equal(1).When(x => x.Result == ClimbResult.Flash)
            .WithMessage("A flash is a send on the first attempt.");
        RuleFor(x => x.Result).IsInEnum();
        RuleFor(x => x.Notes).MaximumLength(2000);
    }
}

public sealed class WorkoutDataValidator : AbstractValidator<WorkoutData>
{
    public WorkoutDataValidator()
    {
        RuleFor(x => x.LocalDate).ValidDate();
        RuleFor(x => x.Title).MaximumLength(100);
        RuleFor(x => x.Notes).MaximumLength(2000);
    }
}

public sealed class WorkoutSetDataValidator : AbstractValidator<WorkoutSetData>
{
    public WorkoutSetDataValidator()
    {
        RuleFor(x => x.WorkoutId).NotEmpty();
        RuleFor(x => x.ExerciseId).NotEmpty();
        RuleFor(x => x.Position).InclusiveBetween(0, 1000);
        RuleFor(x => x.Reps).InclusiveBetween(1, 1000);
        RuleFor(x => x.WeightKg).InclusiveBetween(0, 1000);
        RuleFor(x => x.DurationSeconds).InclusiveBetween(1, 24 * 60 * 60);
        RuleFor(x => x.Rpe).InclusiveBetween(1, 10);
        RuleFor(x => x.Reps).NotNull().When(x => x.DurationSeconds is null)
            .WithMessage("A set needs reps or a duration.");
    }
}
