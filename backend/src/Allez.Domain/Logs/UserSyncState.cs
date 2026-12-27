namespace Allez.Domain.Logs;

/// <summary>One counter per user. Updating it locks the row, so one user's writes run one at a time.</summary>
public sealed class UserSyncState
{
    public Guid UserId { get; init; }
    public long LastVersion { get; set; }
}
