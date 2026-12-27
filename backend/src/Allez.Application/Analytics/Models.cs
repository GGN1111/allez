namespace Allez.Application.Analytics;

public sealed record GradeSends(short Grade, int Flashes, int Redpoints);

/// <summary>SendShare and FlashShare are fractions of all logged climbs, from 0 to 1.</summary>
public sealed record SendRate(int Climbs, int Sends, int Flashes, double SendShare, double FlashShare)
{
    public static SendRate From(int climbs, int sends, int flashes) => new(
        climbs, sends, flashes, climbs == 0 ? 0 : (double)sends / climbs, climbs == 0 ? 0 : (double)flashes / climbs);
}

public sealed record GradeSendRate(short Grade, SendRate Rate);

public sealed record SendRateReport(SendRate Overall, IReadOnlyList<GradeSendRate> ByGrade);

/// <summary>VolumeKg is reps times weight, summed over the week's sets.</summary>
public sealed record WeeklyVolume(
    DateOnly WeekStart, int Sessions, int Climbs, int Attempts, int Workouts, int Sets, decimal VolumeKg);

public sealed record StreakReport(int CurrentWeeks, int LongestWeeks);
