using Allez.Domain.Common;
using Allez.Domain.Logs;

namespace Allez.Domain.Media;

public enum MediaStatus
{
    /// <summary>An upload URL was issued, but the file is not confirmed yet.</summary>
    Pending,
    Ready,

    /// <summary>Hidden from everyone. The file is deleted by the next cleanup.</summary>
    Removed,

    /// <summary>The file is gone. The row stays as a record for moderation.</summary>
    Purged,
}

/// <summary>A photo or video of a climb. The file is in object storage and never passes through the API.</summary>
public sealed class BetaMedia : Entity
{
    public required Guid UserId { get; init; }
    public required Guid ClimbId { get; init; }
    public Climb Climb { get; private init; } = null!;
    public required string ContentType { get; init; }
    public required long SizeBytes { get; init; }

    /// <summary>Public media is shown to other climbers on the problem's page.</summary>
    public required bool IsPublic { get; init; }
    public MediaStatus Status { get; set; } = MediaStatus.Pending;
    public string ObjectKey => $"media/{Id:N}";
}

public enum ReportStatus { Open, Dismissed, Upheld }

public sealed class MediaReport : Entity
{
    public required Guid MediaId { get; init; }
    public BetaMedia Media { get; private init; } = null!;
    public required Guid ReporterId { get; init; }
    public required string Reason { get; init; }
    public ReportStatus Status { get; private set; } = ReportStatus.Open;
    public Guid? ResolvedById { get; private set; }
    public DateTimeOffset? ResolvedAt { get; private set; }

    public void Resolve(ReportStatus outcome, Guid adminId, DateTimeOffset now) =>
        (Status, ResolvedById, ResolvedAt) = (outcome, adminId, now);
}
