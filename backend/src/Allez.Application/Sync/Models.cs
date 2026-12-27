using Allez.Application.Logs;

namespace Allez.Application.Sync;

/// <summary>One row, in either direction. Data is null when the row is deleted.</summary>
public sealed record SyncChange<T>(Guid Id, DateTimeOffset ClientUpdatedAt, bool Deleted, T? Data) where T : class;

public sealed record SyncChanges(
    IReadOnlyList<SyncChange<SessionData>>? Sessions = null,
    IReadOnlyList<SyncChange<ClimbData>>? Climbs = null,
    IReadOnlyList<SyncChange<WorkoutData>>? Workouts = null,
    IReadOnlyList<SyncChange<WorkoutSetData>>? WorkoutSets = null)
{
    public const int MaxCount = 500;

    internal int Count =>
        (Sessions?.Count ?? 0) + (Climbs?.Count ?? 0) + (Workouts?.Count ?? 0) + (WorkoutSets?.Count ?? 0);
}

/// <summary>Cursor is the value from the last response, or 0 to download everything.</summary>
public sealed record SyncRequest(long Cursor, SyncChanges? Changes);

public enum SyncStatus
{
    Applied,

    /// <summary>The server already has this edit, a newer one or a deletion. Its copy is in the response's changes.</summary>
    Stale,
    Rejected,
}

public enum SyncError
{
    /// <summary>The data breaks a rule. Show the message and let the user fix it.</summary>
    Invalid,

    /// <summary>The session or workout does not exist or was deleted. The device should drop this row.</summary>
    ParentMissing,

    /// <summary>The id is taken. The device should retry with a new one.</summary>
    IdUnavailable,
}

public sealed record SyncResult(Guid Id, SyncStatus Status, SyncError? Error = null, string? Message = null);

public sealed record SyncResponse(long Cursor, IReadOnlyList<SyncResult> Results, SyncChanges Changes);
