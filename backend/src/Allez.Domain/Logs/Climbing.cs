using Allez.Domain.Common;
using Allez.Domain.Gyms;

namespace Allez.Domain.Logs;

public enum ClimbResult
{
    /// <summary>Not sent yet.</summary>
    Project,
    Redpoint,
    Flash,
}

public sealed class ClimbingSession : SyncedEntity
{
    public Guid? GymId { get; set; }
    public Gym? Gym { get; private init; }

    /// <summary>The climber's own calendar date, so a late session never shifts to another day.</summary>
    public DateOnly LocalDate { get; set; }
    public int? DurationMinutes { get; set; }
    public string? Notes { get; set; }
    public ICollection<Climb> Climbs { get; } = [];
}

public sealed class Climb : SyncedEntity
{
    public Guid SessionId { get; set; }
    public ClimbingSession Session { get; private init; } = null!;

    /// <summary>Null for outdoor climbs and problems the gym has not registered.</summary>
    public Guid? ProblemId { get; set; }
    public Problem? Problem { get; private init; }

    /// <summary>The grade when it was climbed. Regrading the problem later does not rewrite history.</summary>
    public short Grade { get; set; }
    public string? Color { get; set; }
    public int Attempts { get; set; }
    public ClimbResult Result { get; set; }
    public string? Notes { get; set; }
}
