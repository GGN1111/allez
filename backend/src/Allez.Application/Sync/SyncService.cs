using System.Linq.Expressions;
using Allez.Application.Common;
using Allez.Application.Logs;
using Allez.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Sync;

public sealed class SyncService(IAppDbContext db, ChangeApplier applier)
{
    /// <summary>Applies the device's changes and returns everything it has not seen yet, in one transaction.</summary>
    public async Task<SyncResponse> SyncAsync(Guid userId, SyncRequest request, CancellationToken ct)
    {
        await using var transaction = await db.BeginTransactionAsync(ct);

        long version;
        List<SyncResult> results = [];
        if (request.Changes is { Count: > 0 } changes)
            (version, results) = await applier.ApplyAsync(userId, changes, force: false, ct);
        else
            // Read the counter before the rows: a write in between is then sent again rather than missed.
            version = await db.UserSyncStates.Where(s => s.UserId == userId)
                .Select(s => s.LastVersion).SingleOrDefaultAsync(ct);

        // A cursor from the future means the database was reset, so start over.
        var since = request.Cursor > version ? 0 : request.Cursor;

        // The device may already be past the version of a row it lost a conflict on, so send those explicitly.
        var stale = results.Where(r => r.Status == SyncStatus.Stale).Select(r => r.Id).ToList();

        var response = new SyncResponse(version, results, new SyncChanges(
            await PullAsync(db.ClimbingSessions, s => new SyncChange<SessionData>(
                s.Id, s.ClientUpdatedAt, s.DeletedAt != null, s.DeletedAt != null ? null
                    : new SessionData(s.GymId, s.LocalDate, s.DurationMinutes, s.Notes))),
            await PullAsync(db.Climbs, c => new SyncChange<ClimbData>(
                c.Id, c.ClientUpdatedAt, c.DeletedAt != null, c.DeletedAt != null ? null
                    : new ClimbData(c.SessionId, c.ProblemId, c.Grade, c.Color, c.Attempts, c.Result, c.Notes))),
            await PullAsync(db.Workouts, w => new SyncChange<WorkoutData>(
                w.Id, w.ClientUpdatedAt, w.DeletedAt != null, w.DeletedAt != null ? null
                    : new WorkoutData(w.LocalDate, w.Title, w.Notes))),
            await PullAsync(db.WorkoutSets, s => new SyncChange<WorkoutSetData>(
                s.Id, s.ClientUpdatedAt, s.DeletedAt != null, s.DeletedAt != null ? null
                    : new WorkoutSetData(
                        s.WorkoutId, s.ExerciseId, s.Position, s.Reps, s.WeightKg, s.DurationSeconds, s.Rpe)))));

        await transaction.CommitAsync(ct);
        return response;

        async Task<IReadOnlyList<SyncChange<TData>>> PullAsync<TEntity, TData>(
            DbSet<TEntity> set, Expression<Func<TEntity, SyncChange<TData>>> toChange)
            where TEntity : SyncedEntity
            where TData : class =>
            await set.IgnoreQueryFilters()
                .Where(x => x.UserId == userId && (x.SyncVersion > since || stale.Contains(x.Id)))
                .OrderBy(x => x.SyncVersion).ThenBy(x => x.Id)
                .Select(toChange)
                .ToListAsync(ct);
    }
}
