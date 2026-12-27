using System.Linq.Expressions;
using Allez.Application.Common;
using Allez.Application.Sync;
using Allez.Domain.Logs;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Logs;

/// <summary>Online access to logs. Writes go through ChangeApplier, so they reach the user's phone like any other change.</summary>
public sealed class LogService(IAppDbContext db, ChangeApplier applier)
{
    private static readonly Expression<Func<Climb, ClimbDto>> ToClimbDto = c => new ClimbDto(
        c.Id, c.SessionId, c.ProblemId, c.Problem!.Name, c.Grade, c.Color, c.Attempts, c.Result, c.Notes);

    private static readonly Expression<Func<WorkoutSet, WorkoutSetDto>> ToSetDto = s => new WorkoutSetDto(
        s.Id, s.WorkoutId, s.ExerciseId, s.Exercise.Name, s.Position, s.Reps, s.WeightKg, s.DurationSeconds, s.Rpe);

    public Task<PagedResult<SessionSummary>> GetSessionsAsync(
        Guid userId, int? page, int? pageSize, CancellationToken ct) =>
        db.ClimbingSessions.Where(s => s.UserId == userId)
            .OrderByDescending(s => s.LocalDate).ThenByDescending(s => s.Id)
            .Select(s => new SessionSummary(
                s.Id, s.LocalDate, s.GymId, s.Gym!.Name, s.DurationMinutes,
                s.Climbs.Count,
                s.Climbs.Count(c => c.Result != ClimbResult.Project),
                s.Climbs.Where(c => c.Result != ClimbResult.Project).Max(c => (short?)c.Grade)))
            .ToPageAsync(page, pageSize, ct);

    public async Task<SessionDetail> GetSessionAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var session = await db.ClimbingSessions.Where(s => s.UserId == userId && s.Id == id)
            .Select(s => new { s.LocalDate, s.GymId, GymName = s.Gym!.Name, s.DurationMinutes, s.Notes })
            .SingleOrDefaultAsync(ct) ?? throw new NotFoundException("Session not found.");
        var climbs = await db.Climbs.Where(c => c.SessionId == id)
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .Select(ToClimbDto).ToListAsync(ct);
        return new SessionDetail(
            id, session.LocalDate, session.GymId, session.GymName, session.DurationMinutes, session.Notes, climbs);
    }

    public async Task<SessionDetail> SaveSessionAsync(Guid userId, Guid? id, SessionData data, CancellationToken ct)
    {
        if (id is { } existing && !await db.ClimbingSessions.AnyAsync(s => s.UserId == userId && s.Id == existing, ct))
            throw new NotFoundException("Session not found.");
        var savedId = id ?? Guid.CreateVersion7();
        await WriteAsync(userId, new SyncChanges(Sessions: [Change(savedId, data)]), ct);
        return await GetSessionAsync(userId, savedId, ct);
    }

    public async Task DeleteSessionAsync(Guid userId, Guid id, CancellationToken ct)
    {
        if (!await db.ClimbingSessions.AnyAsync(s => s.UserId == userId && s.Id == id, ct))
            throw new NotFoundException("Session not found.");
        await WriteAsync(userId, new SyncChanges(Sessions: [Deletion<SessionData>(id)]), ct);
    }

    public async Task<ClimbDto> AddClimbAsync(Guid userId, Guid sessionId, ClimbInput input, CancellationToken ct)
    {
        var id = Guid.CreateVersion7();
        await WriteAsync(userId, new SyncChanges(Climbs: [Change(id, input.ToData(sessionId))]), ct);
        return await GetClimbAsync(id, ct);
    }

    public async Task<ClimbDto> UpdateClimbAsync(Guid userId, Guid id, ClimbInput input, CancellationToken ct)
    {
        var sessionId = await FindParentAsync(
            db.Climbs.Where(c => c.UserId == userId && c.Id == id).Select(c => (Guid?)c.SessionId), "Climb", ct);
        await WriteAsync(userId, new SyncChanges(Climbs: [Change(id, input.ToData(sessionId))]), ct);
        return await GetClimbAsync(id, ct);
    }

    public async Task DeleteClimbAsync(Guid userId, Guid id, CancellationToken ct)
    {
        await FindParentAsync(
            db.Climbs.Where(c => c.UserId == userId && c.Id == id).Select(c => (Guid?)c.SessionId), "Climb", ct);
        await WriteAsync(userId, new SyncChanges(Climbs: [Deletion<ClimbData>(id)]), ct);
    }

    public Task<PagedResult<WorkoutSummary>> GetWorkoutsAsync(
        Guid userId, int? page, int? pageSize, CancellationToken ct) =>
        db.Workouts.Where(w => w.UserId == userId)
            .OrderByDescending(w => w.LocalDate).ThenByDescending(w => w.Id)
            .Select(w => new WorkoutSummary(w.Id, w.LocalDate, w.Title, w.Sets.Count))
            .ToPageAsync(page, pageSize, ct);

    public async Task<WorkoutDetail> GetWorkoutAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var workout = await db.Workouts.Where(w => w.UserId == userId && w.Id == id)
            .Select(w => new { w.LocalDate, w.Title, w.Notes })
            .SingleOrDefaultAsync(ct) ?? throw new NotFoundException("Workout not found.");
        var sets = await db.WorkoutSets.Where(s => s.WorkoutId == id)
            .OrderBy(s => s.Position).ThenBy(s => s.Id)
            .Select(ToSetDto).ToListAsync(ct);
        return new WorkoutDetail(id, workout.LocalDate, workout.Title, workout.Notes, sets);
    }

    public async Task<WorkoutDetail> SaveWorkoutAsync(Guid userId, Guid? id, WorkoutData data, CancellationToken ct)
    {
        if (id is { } existing && !await db.Workouts.AnyAsync(w => w.UserId == userId && w.Id == existing, ct))
            throw new NotFoundException("Workout not found.");
        var savedId = id ?? Guid.CreateVersion7();
        await WriteAsync(userId, new SyncChanges(Workouts: [Change(savedId, data)]), ct);
        return await GetWorkoutAsync(userId, savedId, ct);
    }

    public async Task DeleteWorkoutAsync(Guid userId, Guid id, CancellationToken ct)
    {
        if (!await db.Workouts.AnyAsync(w => w.UserId == userId && w.Id == id, ct))
            throw new NotFoundException("Workout not found.");
        await WriteAsync(userId, new SyncChanges(Workouts: [Deletion<WorkoutData>(id)]), ct);
    }

    public async Task<WorkoutSetDto> AddSetAsync(
        Guid userId, Guid workoutId, WorkoutSetInput input, CancellationToken ct)
    {
        var id = Guid.CreateVersion7();
        await WriteAsync(userId, new SyncChanges(WorkoutSets: [Change(id, input.ToData(workoutId))]), ct);
        return await GetSetAsync(id, ct);
    }

    public async Task<WorkoutSetDto> UpdateSetAsync(Guid userId, Guid id, WorkoutSetInput input, CancellationToken ct)
    {
        var workoutId = await FindParentAsync(
            db.WorkoutSets.Where(s => s.UserId == userId && s.Id == id).Select(s => (Guid?)s.WorkoutId), "Set", ct);
        await WriteAsync(userId, new SyncChanges(WorkoutSets: [Change(id, input.ToData(workoutId))]), ct);
        return await GetSetAsync(id, ct);
    }

    public async Task DeleteSetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        await FindParentAsync(
            db.WorkoutSets.Where(s => s.UserId == userId && s.Id == id).Select(s => (Guid?)s.WorkoutId), "Set", ct);
        await WriteAsync(userId, new SyncChanges(WorkoutSets: [Deletion<WorkoutSetData>(id)]), ct);
    }

    public Task<List<ExerciseDto>> GetExercisesAsync(CancellationToken ct) =>
        db.Exercises.OrderBy(e => e.Name)
            .Select(e => new ExerciseDto(e.Id, e.Name, e.Category, e.TrackingType))
            .ToListAsync(ct);

    private async Task<ClimbDto> GetClimbAsync(Guid id, CancellationToken ct) =>
        await db.Climbs.Where(c => c.Id == id).Select(ToClimbDto).SingleOrDefaultAsync(ct)
            ?? throw new NotFoundException("Climb not found.");

    private async Task<WorkoutSetDto> GetSetAsync(Guid id, CancellationToken ct) =>
        await db.WorkoutSets.Where(s => s.Id == id).Select(ToSetDto).SingleOrDefaultAsync(ct)
            ?? throw new NotFoundException("Set not found.");

    private static async Task<Guid> FindParentAsync(IQueryable<Guid?> parentId, string name, CancellationToken ct) =>
        await parentId.SingleOrDefaultAsync(ct) ?? throw new NotFoundException($"{name} not found.");

    private async Task WriteAsync(Guid userId, SyncChanges change, CancellationToken ct)
    {
        await using var transaction = await db.BeginTransactionAsync(ct);
        var result = (await applier.ApplyAsync(userId, change, force: true, ct)).Results.Single();
        switch (result)
        {
            case { Status: SyncStatus.Applied }:
                await transaction.CommitAsync(ct);
                return;
            case { Error: SyncError.Invalid }:
                throw Validation.Error("", result.Message!);
            default:
                // The parent is missing, or the row was deleted a moment ago on another device.
                throw new NotFoundException(result.Message ?? "This item was deleted.");
        }
    }

    // The applier uses server time for online edits, so the timestamp here is not read.
    private static SyncChange<T> Change<T>(Guid id, T data) where T : class => new(id, default, false, data);

    private static SyncChange<T> Deletion<T>(Guid id) where T : class => new(id, default, true, null);
}
