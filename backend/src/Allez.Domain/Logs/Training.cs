using Allez.Domain.Common;

namespace Allez.Domain.Logs;

public enum ExerciseCategory { Pull, Push, Legs, Core, Fingers }

/// <summary>Tells the apps which inputs to show for a set.</summary>
public enum TrackingType { Reps, WeightAndReps, Duration, WeightAndDuration }

/// <summary>From a fixed catalogue that ships with the database.</summary>
public sealed class Exercise
{
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public ExerciseCategory Category { get; init; }
    public TrackingType TrackingType { get; init; }
}

public sealed class Workout : SyncedEntity
{
    public DateOnly LocalDate { get; set; }
    public string? Title { get; set; }
    public string? Notes { get; set; }
    public ICollection<WorkoutSet> Sets { get; } = [];
}

public sealed class WorkoutSet : SyncedEntity
{
    public Guid WorkoutId { get; set; }
    public Workout Workout { get; private init; } = null!;
    public Guid ExerciseId { get; set; }
    public Exercise Exercise { get; private init; } = null!;
    public int Position { get; set; }
    public int? Reps { get; set; }
    public decimal? WeightKg { get; set; }
    public int? DurationSeconds { get; set; }
    public decimal? Rpe { get; set; }
}
