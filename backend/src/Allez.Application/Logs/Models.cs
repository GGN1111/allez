using System.Text.Json.Serialization;
using Allez.Domain.Logs;

namespace Allez.Application.Logs;

// The editable fields of each log type, shared by the REST endpoints and offline sync.

public sealed record SessionData(Guid? GymId, DateOnly LocalDate, int? DurationMinutes, string? Notes);

public sealed record ClimbData(
    Guid SessionId,
    Guid? ProblemId,
    [property: JsonRequired] short Grade,
    string? Color,
    int Attempts,
    [property: JsonRequired] ClimbResult Result,
    string? Notes);

public sealed record WorkoutData(DateOnly LocalDate, string? Title, string? Notes);

public sealed record WorkoutSetData(
    Guid WorkoutId,
    Guid ExerciseId,
    int Position,
    int? Reps,
    decimal? WeightKg,
    int? DurationSeconds,
    decimal? Rpe);

// REST bodies for children: the parent comes from the URL.

public sealed record ClimbInput(
    Guid? ProblemId,
    [property: JsonRequired] short Grade,
    string? Color,
    int Attempts,
    [property: JsonRequired] ClimbResult Result,
    string? Notes)
{
    public ClimbData ToData(Guid sessionId) => new(sessionId, ProblemId, Grade, Color, Attempts, Result, Notes);
}

public sealed record WorkoutSetInput(
    Guid ExerciseId, int Position, int? Reps, decimal? WeightKg, int? DurationSeconds, decimal? Rpe)
{
    public WorkoutSetData ToData(Guid workoutId) =>
        new(workoutId, ExerciseId, Position, Reps, WeightKg, DurationSeconds, Rpe);
}

public sealed record SessionSummary(
    Guid Id,
    DateOnly LocalDate,
    Guid? GymId,
    string? GymName,
    int? DurationMinutes,
    int ClimbCount,
    int SendCount,
    short? TopGrade);

public sealed record ClimbDto(
    Guid Id,
    Guid SessionId,
    Guid? ProblemId,
    string? ProblemName,
    short Grade,
    string? Color,
    int Attempts,
    ClimbResult Result,
    string? Notes);

public sealed record SessionDetail(
    Guid Id,
    DateOnly LocalDate,
    Guid? GymId,
    string? GymName,
    int? DurationMinutes,
    string? Notes,
    IReadOnlyList<ClimbDto> Climbs);

public sealed record WorkoutSummary(Guid Id, DateOnly LocalDate, string? Title, int SetCount);

public sealed record WorkoutSetDto(
    Guid Id,
    Guid WorkoutId,
    Guid ExerciseId,
    string ExerciseName,
    int Position,
    int? Reps,
    decimal? WeightKg,
    int? DurationSeconds,
    decimal? Rpe);

public sealed record WorkoutDetail(
    Guid Id, DateOnly LocalDate, string? Title, string? Notes, IReadOnlyList<WorkoutSetDto> Sets);

public sealed record ExerciseDto(Guid Id, string Name, ExerciseCategory Category, TrackingType TrackingType);
