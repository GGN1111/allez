namespace Allez.Domain.Common;

/// <summary>A row the user owns and can edit offline. Its id is generated on the device.</summary>
public abstract class SyncedEntity : Entity
{
    public Guid UserId { get; init; }

    /// <summary>When the user made the edit. Decides which of two edits wins.</summary>
    public DateTimeOffset ClientUpdatedAt { get; set; }

    /// <summary>The user's change counter at the last write. Decides what a device still has to download.</summary>
    public long SyncVersion { get; set; }

    /// <summary>Deleted rows are kept as tombstones, so other devices learn about the deletion.</summary>
    public DateTimeOffset? DeletedAt { get; set; }
}
