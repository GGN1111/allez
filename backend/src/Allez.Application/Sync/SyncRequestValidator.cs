using FluentValidation;

namespace Allez.Application.Sync;

/// <summary>Checks the envelope only. Each row is validated on its own, so one bad row cannot block the rest.</summary>
public sealed class SyncRequestValidator : AbstractValidator<SyncRequest>
{
    public SyncRequestValidator()
    {
        RuleFor(x => x.Cursor).GreaterThanOrEqualTo(0);
        RuleFor(x => x.Changes!.Count).LessThanOrEqualTo(SyncChanges.MaxCount)
            .When(x => x.Changes is not null)
            .OverridePropertyName("Changes")
            .WithMessage($"Send at most {SyncChanges.MaxCount} changes per request.");
        RuleFor(x => x.Changes).Must(HaveIds!)
            .When(x => x.Changes is not null)
            .WithMessage("Every change needs an id.");
    }

    private static bool HaveIds(SyncChanges changes) =>
        Valid(changes.Sessions) && Valid(changes.Climbs) && Valid(changes.Workouts) && Valid(changes.WorkoutSets);

    // JSON can put nulls in a list even though the type says otherwise.
    private static bool Valid<T>(IReadOnlyList<SyncChange<T>?>? changes) where T : class =>
        changes is null || changes.All(c => c is not null && c.Id != Guid.Empty);
}
