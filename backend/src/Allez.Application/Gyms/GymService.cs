using System.Linq.Expressions;
using Allez.Application.Common;
using Allez.Domain.Gyms;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Gyms;

/// <summary>What climbers can see: active gyms and walls, and the problems on them.</summary>
public sealed class GymService(IAppDbContext db)
{
    internal static readonly Expression<Func<Problem, ProblemDto>> ToDto = p => new ProblemDto(
        p.Id, p.ShortCode, p.Name, p.Grade, p.Color, p.SetterName, p.DateSet, p.ArchivedAt,
        p.WallId, p.Wall.Name, p.Wall.GymId, p.Wall.Gym.Name);

    public Task<List<GymDto>> GetGymsAsync(CancellationToken ct) =>
        db.Gyms.Where(g => g.IsActive)
            .OrderBy(g => g.Name).ThenBy(g => g.Id)
            .Select(g => new GymDto(g.Id, g.Name, g.City, g.IsActive))
            .ToListAsync(ct);

    public async Task<List<WallDto>> GetWallsAsync(Guid gymId, CancellationToken ct)
    {
        await EnsureGymIsActiveAsync(gymId, ct);
        return await db.Walls.Where(w => w.GymId == gymId && w.IsActive)
            .OrderBy(w => w.SortOrder).ThenBy(w => w.Name)
            .Select(w => new WallDto(w.Id, w.GymId, w.Name, w.SortOrder, w.IsActive))
            .ToListAsync(ct);
    }

    /// <summary>Not paged: a gym has a few hundred active problems, and the mobile app caches the whole set for offline use.</summary>
    public async Task<List<ProblemDto>> GetActiveProblemsAsync(Guid gymId, CancellationToken ct)
    {
        await EnsureGymIsActiveAsync(gymId, ct);
        return await db.Problems
            .Where(p => p.Wall.GymId == gymId && p.Wall.IsActive && p.ArchivedAt == null)
            .OrderBy(p => p.Wall.SortOrder).ThenBy(p => p.Grade).ThenBy(p => p.Id)
            .Select(ToDto)
            .ToListAsync(ct);
    }

    /// <summary>Also finds archived problems, so an old label can say so instead of failing.</summary>
    public async Task<ProblemDto> GetByCodeAsync(string shortCode, CancellationToken ct)
    {
        var code = shortCode.ToUpperInvariant();
        var problem = code.Length == Problem.ShortCodeLength && code.All(char.IsAsciiLetterOrDigit)
            ? await db.Problems.Where(p => p.ShortCode == code).Select(ToDto).SingleOrDefaultAsync(ct)
            : null;
        return problem ?? throw new NotFoundException("No problem has this code.");
    }

    private async Task EnsureGymIsActiveAsync(Guid gymId, CancellationToken ct)
    {
        if (!await db.Gyms.AnyAsync(g => g.Id == gymId && g.IsActive, ct))
            throw new NotFoundException("Gym not found.");
    }
}
