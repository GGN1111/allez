using Allez.Application.Common;
using Allez.Domain.Logs;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Analytics;

/// <summary>Totals are computed in PostgreSQL. Only the week arithmetic runs in memory, on one row per active day.</summary>
public sealed class AnalyticsService(IAppDbContext db, TimeProvider clock)
{
    private const int DefaultWeeks = 12;
    private const int MaxWeeks = 104;

    /// <summary>Sends per grade, hardest first. Unsent projects are not part of a pyramid.</summary>
    public async Task<List<GradeSends>> GetGradePyramidAsync(
        Guid userId, DateOnly? from, DateOnly? to, CancellationToken ct) =>
        await ClimbsIn(userId, from, to)
            .Where(c => c.Result != ClimbResult.Project)
            .GroupBy(c => c.Grade)
            .OrderByDescending(g => g.Key)
            .Select(g => new GradeSends(
                g.Key,
                g.Count(c => c.Result == ClimbResult.Flash),
                g.Count(c => c.Result == ClimbResult.Redpoint)))
            .ToListAsync(ct);

    public async Task<SendRateReport> GetSendRateAsync(
        Guid userId, DateOnly? from, DateOnly? to, CancellationToken ct)
    {
        var grades = await ClimbsIn(userId, from, to)
            .GroupBy(c => c.Grade)
            .OrderBy(g => g.Key)
            .Select(g => new
            {
                Grade = g.Key,
                Climbs = g.Count(),
                Sends = g.Count(c => c.Result != ClimbResult.Project),
                Flashes = g.Count(c => c.Result == ClimbResult.Flash),
            })
            .ToListAsync(ct);

        return new SendRateReport(
            SendRate.From(grades.Sum(g => g.Climbs), grades.Sum(g => g.Sends), grades.Sum(g => g.Flashes)),
            [.. grades.Select(g => new GradeSendRate(g.Grade, SendRate.From(g.Climbs, g.Sends, g.Flashes)))]);
    }

    /// <summary>One entry per week, including empty weeks, so charts need no gap filling.</summary>
    public async Task<List<WeeklyVolume>> GetVolumeAsync(
        Guid userId, DateOnly? from, DateOnly? to, CancellationToken ct)
    {
        var end = to ?? Today();
        CheckRange(from, end);
        var firstWeek = Weeks.StartOf(from ?? end.AddDays(-7 * (DefaultWeeks - 1)));
        var weekCount = (Weeks.StartOf(end).DayNumber - firstWeek.DayNumber) / 7 + 1;
        if (weekCount > MaxWeeks)
            throw Validation.Error(nameof(from), $"The range can cover at most {MaxWeeks} weeks.");

        // Whole weeks only: a partial first week would look like a drop in training.
        var sessionDays = await db.ClimbingSessions
            .Where(s => s.UserId == userId && s.LocalDate >= firstWeek && s.LocalDate <= end)
            .GroupBy(s => s.LocalDate)
            .Select(g => new { Date = g.Key, Count = g.Count() })
            .ToListAsync(ct);
        var climbDays = await ClimbsIn(userId, firstWeek, end)
            .GroupBy(c => c.Session.LocalDate)
            .Select(g => new { Date = g.Key, Count = g.Count(), Attempts = g.Sum(c => c.Attempts) })
            .ToListAsync(ct);
        var workoutDays = await db.Workouts
            .Where(w => w.UserId == userId && w.LocalDate >= firstWeek && w.LocalDate <= end)
            .GroupBy(w => w.LocalDate)
            .Select(g => new { Date = g.Key, Count = g.Count() })
            .ToListAsync(ct);
        var setDays = await db.WorkoutSets
            .Where(s => s.UserId == userId && s.Workout.LocalDate >= firstWeek && s.Workout.LocalDate <= end)
            .GroupBy(s => s.Workout.LocalDate)
            .Select(g => new { Date = g.Key, Count = g.Count(), VolumeKg = g.Sum(s => (s.Reps ?? 0) * (s.WeightKg ?? 0)) })
            .ToListAsync(ct);

        return [.. Enumerable.Range(0, weekCount).Select(i =>
        {
            var week = firstWeek.AddDays(7 * i);
            bool InWeek(DateOnly date) => Weeks.StartOf(date) == week;
            return new WeeklyVolume(
                week,
                sessionDays.Where(d => InWeek(d.Date)).Sum(d => d.Count),
                climbDays.Where(d => InWeek(d.Date)).Sum(d => d.Count),
                climbDays.Where(d => InWeek(d.Date)).Sum(d => d.Attempts),
                workoutDays.Where(d => InWeek(d.Date)).Sum(d => d.Count),
                setDays.Where(d => InWeek(d.Date)).Sum(d => d.Count),
                setDays.Where(d => InWeek(d.Date)).Sum(d => d.VolumeKg));
        })];
    }

    /// <param name="today">The user's local date. The server's UTC date can be a day behind or ahead.</param>
    public async Task<StreakReport> GetStreaksAsync(Guid userId, DateOnly? today, CancellationToken ct)
    {
        CheckRange(null, today);
        var dates = await db.ClimbingSessions.Where(s => s.UserId == userId).Select(s => s.LocalDate)
            .Union(db.Workouts.Where(w => w.UserId == userId).Select(w => w.LocalDate))
            .ToListAsync(ct);
        var (current, longest) = Weeks.Streaks(dates, today ?? Today());
        return new StreakReport(current, longest);
    }

    private IQueryable<Climb> ClimbsIn(Guid userId, DateOnly? from, DateOnly? to)
    {
        CheckRange(from, to);
        var climbs = db.Climbs.Where(c => c.UserId == userId);
        if (from is not null)
            climbs = climbs.Where(c => c.Session.LocalDate >= from);
        if (to is not null)
            climbs = climbs.Where(c => c.Session.LocalDate <= to);
        return climbs;
    }

    private static void CheckRange(DateOnly? from, DateOnly? to)
    {
        // The bounds also keep week arithmetic inside DateOnly's range.
        var (min, max) = (new DateOnly(2000, 1, 1), new DateOnly(2100, 1, 1));
        if (from < min || from > max)
            throw Validation.Error(nameof(from), "The date is out of range.");
        if (to < min || to > max)
            throw Validation.Error(nameof(to), "The date is out of range.");
        if (from > to)
            throw Validation.Error(nameof(from), "The start date must not be after the end date.");
    }

    private DateOnly Today() => DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
}
