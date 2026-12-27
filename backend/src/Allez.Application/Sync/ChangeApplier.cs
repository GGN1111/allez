using Allez.Application.Common;
using Allez.Application.Logs;
using Allez.Domain.Common;
using Allez.Domain.Logs;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Sync;

/// <summary>
/// The only place that writes logs, for both REST and sync, so both follow the same rules:
/// the last edit wins, a deletion always wins, and deleting a parent deletes its children.
/// The caller owns the transaction.
/// </summary>
public sealed class ChangeApplier(
    IAppDbContext db,
    TimeProvider clock,
    IValidator<SessionData> sessionValidator,
    IValidator<ClimbData> climbValidator,
    IValidator<WorkoutData> workoutValidator,
    IValidator<WorkoutSetData> setValidator)
{
    /// <param name="force">For online edits, which are made against current data and so skip the timestamp check.</param>
    public async Task<(long Version, List<SyncResult> Results)> ApplyAsync(
        Guid userId, SyncChanges changes, bool force, CancellationToken ct)
    {
        // Take the user's lock before reading, so the rows cannot change between the check and the write.
        var version = await db.NextSyncVersionAsync(userId, ct);
        var batch = new Batch(userId, version, ToDbPrecision(clock.GetUtcNow()), force);

        var sessionChanges = changes.Sessions ?? [];
        var climbChanges = changes.Climbs ?? [];
        var workoutChanges = changes.Workouts ?? [];
        var setChanges = changes.WorkoutSets ?? [];

        var sessions = await LoadAsync(db.ClimbingSessions,
            sessionChanges.Select(c => c.Id).Concat(climbChanges.Select(c => c.Data?.SessionId ?? Guid.Empty)), ct);
        var climbs = await LoadAsync(db.Climbs, climbChanges.Select(c => c.Id), ct);
        var workouts = await LoadAsync(db.Workouts,
            workoutChanges.Select(c => c.Id).Concat(setChanges.Select(c => c.Data?.WorkoutId ?? Guid.Empty)), ct);
        var sets = await LoadAsync(db.WorkoutSets, setChanges.Select(c => c.Id), ct);

        var gymIds = await ExistingIdsAsync(db.Gyms.Select(g => g.Id), sessionChanges.Select(c => c.Data?.GymId), ct);
        var problemIds = await ExistingIdsAsync(
            db.Problems.Select(p => p.Id), climbChanges.Select(c => c.Data?.ProblemId), ct);
        var exerciseIds = await ExistingIdsAsync(
            db.Exercises.Select(e => e.Id), setChanges.Select(c => c.Data?.ExerciseId), ct);

        // Children of deleted parents, loaded up front so a cascade sees the same tracked rows as the batch.
        var deletedSessions = sessionChanges.Where(c => c.Deleted).Select(c => c.Id).ToList();
        var childClimbs = deletedSessions.Count == 0 ? [] : await db.Climbs
            .Where(c => c.UserId == userId && deletedSessions.Contains(c.SessionId)).ToListAsync(ct);
        var deletedWorkouts = workoutChanges.Where(c => c.Deleted).Select(c => c.Id).ToList();
        var childSets = deletedWorkouts.Count == 0 ? [] : await db.WorkoutSets
            .Where(s => s.UserId == userId && deletedWorkouts.Contains(s.WorkoutId)).ToListAsync(ct);

        // Parents first, because a child may arrive in the same batch as its new parent.
        foreach (var change in sessionChanges)
            Apply(batch, change, sessions, db.ClimbingSessions, sessionValidator,
                data => data.GymId is { } id && !gymIds.Contains(id) ? Invalid("This gym does not exist.") : null,
                (session, data) =>
                {
                    session.GymId = data.GymId;
                    session.LocalDate = data.LocalDate;
                    session.DurationMinutes = data.DurationMinutes;
                    session.Notes = data.Notes;
                },
                session => childClimbs.Where(c => c.SessionId == session.Id));

        foreach (var change in climbChanges)
            Apply(batch, change, climbs, db.Climbs, climbValidator,
                data => !IsUsableParent(batch, sessions, data.SessionId) ? ParentMissing("session")
                    : data.ProblemId is { } id && !problemIds.Contains(id) ? Invalid("This problem does not exist.")
                    : null,
                (climb, data) =>
                {
                    climb.SessionId = data.SessionId;
                    climb.ProblemId = data.ProblemId;
                    climb.Grade = data.Grade;
                    climb.Color = data.Color;
                    climb.Attempts = data.Attempts;
                    climb.Result = data.Result;
                    climb.Notes = data.Notes;
                });

        foreach (var change in workoutChanges)
            Apply(batch, change, workouts, db.Workouts, workoutValidator,
                _ => null,
                (workout, data) =>
                {
                    workout.LocalDate = data.LocalDate;
                    workout.Title = data.Title;
                    workout.Notes = data.Notes;
                },
                workout => childSets.Where(s => s.WorkoutId == workout.Id));

        foreach (var change in setChanges)
            Apply(batch, change, sets, db.WorkoutSets, setValidator,
                data => !IsUsableParent(batch, workouts, data.WorkoutId) ? ParentMissing("workout")
                    : !exerciseIds.Contains(data.ExerciseId) ? Invalid("This exercise does not exist.")
                    : null,
                (set, data) =>
                {
                    set.WorkoutId = data.WorkoutId;
                    set.ExerciseId = data.ExerciseId;
                    set.Position = data.Position;
                    set.Reps = data.Reps;
                    set.WeightKg = data.WeightKg;
                    set.DurationSeconds = data.DurationSeconds;
                    set.Rpe = data.Rpe;
                });

        await db.SaveChangesAsync(ct);
        return (version, batch.Results);
    }

    private static void Apply<TEntity, TData>(
        Batch batch,
        SyncChange<TData> change,
        Dictionary<Guid, TEntity> existing,
        DbSet<TEntity> set,
        IValidator<TData> validator,
        Func<TData, (SyncError Error, string Message)?> checkReferences,
        Action<TEntity, TData> copy,
        Func<TEntity, IEnumerable<SyncedEntity>>? children = null)
        where TEntity : SyncedEntity, new()
        where TData : class
    {
        var row = existing.GetValueOrDefault(change.Id);
        if (row is not null && row.UserId != batch.UserId)
        {
            batch.Reject(change.Id, SyncError.IdUnavailable, "This id is already in use.");
            return;
        }

        if (row?.DeletedAt is not null)
        {
            batch.Add(change.Id, SyncStatus.Stale);
            return;
        }

        // A device with a fast clock must not win every future conflict.
        var editedAt = batch.Force ? batch.Now : ToDbPrecision(change.ClientUpdatedAt);
        if (editedAt > batch.Now)
            editedAt = batch.Now;

        if (change.Deleted)
        {
            // An unknown row was created and deleted on the device before it ever synced.
            if (row is not null)
            {
                foreach (var child in children?.Invoke(row) ?? [])
                    MarkDeleted(batch, child, editedAt);
                MarkDeleted(batch, row, editedAt);
            }

            batch.Add(change.Id, SyncStatus.Applied);
            return;
        }

        // "Same or older" also makes retries safe: a resent change is simply stale.
        if (row is not null && !batch.Force && editedAt <= row.ClientUpdatedAt)
        {
            batch.Add(change.Id, SyncStatus.Stale);
            return;
        }

        if (change.Data is null)
        {
            batch.Reject(change.Id, SyncError.Invalid, "The data is missing.");
            return;
        }

        var validation = validator.Validate(change.Data);
        if (!validation.IsValid)
        {
            batch.Reject(change.Id, SyncError.Invalid, string.Join(" ", validation.Errors.Select(e => e.ErrorMessage)));
            return;
        }

        if (checkReferences(change.Data) is { } problem)
        {
            batch.Reject(change.Id, problem.Error, problem.Message);
            return;
        }

        if (row is null)
        {
            row = new TEntity { Id = change.Id, UserId = batch.UserId };
            existing.Add(row.Id, row);
            set.Add(row);
        }

        copy(row, change.Data);
        row.ClientUpdatedAt = editedAt;
        row.SyncVersion = batch.Version;
        batch.Add(change.Id, SyncStatus.Applied);
    }

    private static void MarkDeleted(Batch batch, SyncedEntity row, DateTimeOffset editedAt)
    {
        row.DeletedAt = batch.Now;
        row.ClientUpdatedAt = editedAt;
        row.SyncVersion = batch.Version;
    }

    private static bool IsUsableParent<T>(Batch batch, Dictionary<Guid, T> parents, Guid id) where T : SyncedEntity =>
        parents.TryGetValue(id, out var parent) && parent.UserId == batch.UserId && parent.DeletedAt is null;

    private static (SyncError, string)? Invalid(string message) => (SyncError.Invalid, message);

    private static (SyncError, string)? ParentMissing(string parent) =>
        (SyncError.ParentMissing, $"This {parent} does not exist or was deleted.");

    // Loads other users' rows and deleted rows too: both decide the outcome.
    private static async Task<Dictionary<Guid, T>> LoadAsync<T>(
        DbSet<T> set, IEnumerable<Guid> ids, CancellationToken ct) where T : SyncedEntity
    {
        var wanted = ids.Where(id => id != Guid.Empty).Distinct().ToList();
        return wanted.Count == 0
            ? []
            : await set.IgnoreQueryFilters().Where(x => wanted.Contains(x.Id)).ToDictionaryAsync(x => x.Id, ct);
    }

    private static async Task<HashSet<Guid>> ExistingIdsAsync(
        IQueryable<Guid> source, IEnumerable<Guid?> ids, CancellationToken ct)
    {
        var wanted = ids.OfType<Guid>().Distinct().ToList();
        return wanted.Count == 0 ? [] : await source.Where(id => wanted.Contains(id)).ToHashSetAsync(ct);
    }

    // PostgreSQL keeps microseconds and .NET has 100 ns ticks. Without this, a resent change would look newer.
    private static DateTimeOffset ToDbPrecision(DateTimeOffset value)
    {
        var utc = value.ToUniversalTime();
        return utc.AddTicks(-(utc.Ticks % TimeSpan.TicksPerMicrosecond));
    }

    private sealed record Batch(Guid UserId, long Version, DateTimeOffset Now, bool Force)
    {
        public List<SyncResult> Results { get; } = [];

        public void Add(Guid id, SyncStatus status) => Results.Add(new SyncResult(id, status));

        public void Reject(Guid id, SyncError error, string message) =>
            Results.Add(new SyncResult(id, SyncStatus.Rejected, error, message));
    }
}
