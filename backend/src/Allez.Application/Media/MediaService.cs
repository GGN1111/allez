using Allez.Application.Common;
using Allez.Domain.Media;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Media;

public sealed class MediaService(IAppDbContext db, IMediaStorage storage, IUserNames userNames, TimeProvider clock)
{
    private static readonly TimeSpan UploadLifetime = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan DownloadLifetime = TimeSpan.FromHours(1);

    public async Task<UploadTicket> RequestUploadAsync(Guid userId, UploadRequest request, CancellationToken ct)
    {
        if (!await db.Climbs.AnyAsync(c => c.Id == request.ClimbId && c.UserId == userId, ct))
            throw new NotFoundException("Climb not found. Sync it before uploading media.");

        var media = new BetaMedia
        {
            UserId = userId,
            ClimbId = request.ClimbId,
            ContentType = request.ContentType,
            SizeBytes = request.SizeBytes,
            IsPublic = request.IsPublic,
        };
        db.BetaMedia.Add(media);
        await db.SaveChangesAsync(ct);

        var expiresAt = clock.GetUtcNow() + UploadLifetime;
        return new UploadTicket(
            media.Id,
            storage.CreateUploadUrl(media.ObjectKey, media.ContentType, media.SizeBytes, expiresAt),
            media.ContentType,
            expiresAt);
    }

    /// <summary>Trusts what is in storage, not what the client says. Safe to call again.</summary>
    public async Task<MediaDto> CompleteUploadAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var media = await FindOwnAsync(userId, id, ct);
        if (media.Status == MediaStatus.Pending)
        {
            var stored = await storage.FindAsync(media.ObjectKey, ct)
                ?? throw new ConflictException("The file has not been uploaded yet.");
            if (stored != new StoredObject(media.SizeBytes, media.ContentType))
            {
                media.Status = MediaStatus.Removed;
                await db.SaveChangesAsync(ct);
                throw new ConflictException("The uploaded file does not match the request. Please upload it again.");
            }

            media.Status = MediaStatus.Ready;
            await db.SaveChangesAsync(ct);
        }

        return (await ToDtosAsync(db.BetaMedia.Where(m => m.Id == id), ct)).Single();
    }

    public async Task<List<MediaDto>> GetForClimbAsync(Guid userId, Guid climbId, CancellationToken ct)
    {
        if (!await db.Climbs.AnyAsync(c => c.Id == climbId && c.UserId == userId, ct))
            throw new NotFoundException("Climb not found.");
        return await ToDtosAsync(
            db.BetaMedia.Where(m => m.ClimbId == climbId && m.Status == MediaStatus.Ready), ct);
    }

    /// <summary>The newest public beta for a problem, from all climbers.</summary>
    public Task<List<MediaDto>> GetForProblemAsync(Guid problemId, CancellationToken ct) =>
        ToDtosAsync(Public().Where(m => m.Climb.ProblemId == problemId), ct);

    public async Task DeleteAsync(Guid userId, Guid id, CancellationToken ct)
    {
        (await FindOwnAsync(userId, id, ct)).Status = MediaStatus.Removed;
        await db.SaveChangesAsync(ct);
    }

    public async Task ReportAsync(Guid userId, Guid id, ReportInput input, CancellationToken ct)
    {
        if (!await Public().AnyAsync(m => m.Id == id && m.Climb.ProblemId != null, ct))
            throw new NotFoundException("Media not found.");

        // Reporting twice, even in parallel, has the same effect as reporting once.
        if (await db.MediaReports.AnyAsync(r => r.MediaId == id && r.ReporterId == userId, ct))
            return;
        db.MediaReports.Add(new MediaReport { MediaId = id, ReporterId = userId, Reason = input.Reason.Trim() });
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException) when (!ct.IsCancellationRequested)
        {
            if (!await db.MediaReports.AnyAsync(r => r.MediaId == id && r.ReporterId == userId, ct))
                throw;
        }
    }

    public async Task<PagedResult<ReportDto>> GetReportsAsync(
        ReportStatus status, int? page, int? pageSize, CancellationToken ct)
    {
        // Deleted climbs are included: a report must not vanish because the owner deleted the evidence.
        var reports = await db.MediaReports.IgnoreQueryFilters()
            .Where(r => r.Status == status)
            .OrderBy(r => r.CreatedAt).ThenBy(r => r.Id)
            .Select(r => new { Report = r, r.Media })
            .ToPageAsync(page, pageSize, ct);

        var expiresAt = clock.GetUtcNow() + DownloadLifetime;
        return new PagedResult<ReportDto>(
            [.. reports.Items.Select(x => new ReportDto(
                x.Report.Id,
                x.Media.Id,
                x.Media.Status == MediaStatus.Ready ? storage.CreateDownloadUrl(x.Media.ObjectKey, expiresAt) : null,
                x.Media.ContentType,
                x.Report.Reason,
                x.Report.Status,
                x.Report.CreatedAt))],
            reports.Page, reports.PageSize, reports.Total);
    }

    /// <summary>Removing the media settles every open report about it.</summary>
    public async Task ResolveReportAsync(Guid adminId, Guid reportId, ReportDecision decision, CancellationToken ct)
    {
        var report = await db.MediaReports.Include(r => r.Media).IgnoreQueryFilters()
            .SingleOrDefaultAsync(r => r.Id == reportId, ct) ?? throw new NotFoundException("Report not found.");
        if (report.Status != ReportStatus.Open)
            throw new ConflictException("This report has already been resolved.");

        var now = clock.GetUtcNow();
        if (decision == ReportDecision.Dismiss)
        {
            report.Resolve(ReportStatus.Dismissed, adminId, now);
        }
        else
        {
            var open = await db.MediaReports
                .Where(r => r.MediaId == report.MediaId && r.Status == ReportStatus.Open).ToListAsync(ct);
            foreach (var item in open)
                item.Resolve(ReportStatus.Upheld, adminId, now);
            if (report.Media.Status != MediaStatus.Purged)
                report.Media.Status = MediaStatus.Removed;
        }

        await db.SaveChangesAsync(ct);
    }

    private IQueryable<BetaMedia> Public() =>
        db.BetaMedia.Where(m => m.IsPublic && m.Status == MediaStatus.Ready);

    private async Task<BetaMedia> FindOwnAsync(Guid userId, Guid id, CancellationToken ct) =>
        await db.BetaMedia.SingleOrDefaultAsync(
            m => m.Id == id && m.UserId == userId
                && (m.Status == MediaStatus.Pending || m.Status == MediaStatus.Ready), ct)
            ?? throw new NotFoundException("Media not found.");

    private async Task<List<MediaDto>> ToDtosAsync(IQueryable<BetaMedia> query, CancellationToken ct)
    {
        var media = await query.OrderByDescending(m => m.CreatedAt).ThenBy(m => m.Id).Take(50).ToListAsync(ct);
        var names = await userNames.GetAsync([.. media.Select(m => m.UserId).Distinct()], ct);
        var expiresAt = clock.GetUtcNow() + DownloadLifetime;
        return [.. media.Select(m => new MediaDto(
            m.Id, m.ClimbId, m.ContentType, m.IsPublic,
            storage.CreateDownloadUrl(m.ObjectKey, expiresAt),
            names.GetValueOrDefault(m.UserId, ""), m.CreatedAt))];
    }
}
