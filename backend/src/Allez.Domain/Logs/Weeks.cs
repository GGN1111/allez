namespace Allez.Domain.Logs;

/// <summary>Weeks start on Monday and are identified by that date.</summary>
public static class Weeks
{
    public static DateOnly StartOf(DateOnly date) => date.AddDays(-(((int)date.DayOfWeek + 6) % 7));

    /// <summary>
    /// Streaks count weeks, not days, because rest days are part of training. The current week cannot
    /// break a streak before it is over.
    /// </summary>
    public static (int Current, int Longest) Streaks(IEnumerable<DateOnly> activeDates, DateOnly today)
    {
        var thisWeek = StartOf(today);
        var weeks = activeDates.Select(StartOf).Where(w => w <= thisWeek).ToHashSet();

        var longest = 0;
        foreach (var start in weeks.Where(w => !weeks.Contains(w.AddDays(-7))))
        {
            var length = 1;
            while (weeks.Contains(start.AddDays(7 * length)))
                length++;
            longest = Math.Max(longest, length);
        }

        var current = 0;
        var last = weeks.Contains(thisWeek) ? thisWeek : thisWeek.AddDays(-7);
        while (weeks.Contains(last.AddDays(-7 * current)))
            current++;

        return (current, longest);
    }
}
