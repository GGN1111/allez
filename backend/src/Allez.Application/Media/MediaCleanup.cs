using Allez.Application.Common;
using Allez.Domain.Media;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Media;

/// <summary>
/// Deletes files nobody can reach any more: removed media, abandoned uploads and media of deleted climbs.
/// Requests only mark rows, so they stay fast and cannot fail halfway when storage is down.
/// </summary>
public sealed class MediaCleanup(IAppDbContext db, IMediaStorage storage, TimeProvider clock)
{
    /// <summary>Much longer than an upload URL lives, so no upload can still be running.</summary>
    public static readonly TimeSpan AbandonedAfter = TimeSpan.FromDays(1);
    private const int BatchSize = 100;

    /// <returns>The number of files deleted, at most one batch.</returns>
    public async Task<int> RunAsync(CancellationToken ct)
    {
        var abandonedBefore = clock.GetUtcNow() - AbandonedAfter;
        var media = await db.BetaMedia.IgnoreQueryFilters()
            .Where(m => m.Status == MediaStatus.Removed
                || (m.Status == MediaStatus.Pending && m.CreatedAt < abandonedBefore)
                || (m.Status == MediaStatus.Ready && m.Climb.DeletedAt != null))
            .OrderBy(m => m.CreatedAt)
            .Take(BatchSize)
            .ToListAsync(ct);

        foreach (var item in media)
        {
            await storage.DeleteAsync(item.ObjectKey, ct);
            item.Status = MediaStatus.Purged;
            await db.SaveChangesAsync(ct);
        }

        return media.Count;
    }
}
