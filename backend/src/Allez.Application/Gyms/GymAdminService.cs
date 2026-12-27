using Allez.Application.Common;
using Allez.Domain.Gyms;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Gyms;

public sealed class GymAdminService(IAppDbContext db, TimeProvider clock)
{
    public Task<List<GymDto>> GetGymsAsync(CancellationToken ct) =>
        db.Gyms.OrderBy(g => g.Name).ThenBy(g => g.Id)
            .Select(g => new GymDto(g.Id, g.Name, g.City, g.IsActive))
            .ToListAsync(ct);

    public Task<List<WallDto>> GetWallsAsync(Guid gymId, CancellationToken ct) =>
        db.Walls.Where(w => w.GymId == gymId)
            .OrderBy(w => w.SortOrder).ThenBy(w => w.Name)
            .Select(w => new WallDto(w.Id, w.GymId, w.Name, w.SortOrder, w.IsActive))
            .ToListAsync(ct);

    public Task<PagedResult<ProblemDto>> GetProblemsAsync(
        Guid? gymId, Guid? wallId, bool? archived, int? page, int? pageSize, CancellationToken ct)
    {
        var query = db.Problems.AsQueryable();
        if (gymId is not null)
            query = query.Where(p => p.Wall.GymId == gymId);
        if (wallId is not null)
            query = query.Where(p => p.WallId == wallId);
        if (archived is not null)
            query = query.Where(p => (p.ArchivedAt != null) == archived);

        return query.OrderByDescending(p => p.DateSet).ThenByDescending(p => p.Id)
            .Select(GymService.ToDto)
            .ToPageAsync(page, pageSize, ct);
    }

    public async Task<GymDto> CreateGymAsync(GymInput input, CancellationToken ct)
    {
        var gym = new Gym { Name = input.Name.Trim(), City = input.City.Trim(), IsActive = input.IsActive };
        db.Gyms.Add(gym);
        await db.SaveChangesAsync(ct);
        return ToDto(gym);
    }

    public async Task<GymDto> UpdateGymAsync(Guid id, GymInput input, CancellationToken ct)
    {
        var gym = await db.Gyms.SingleOrDefaultAsync(g => g.Id == id, ct) ?? throw new NotFoundException("Gym not found.");
        (gym.Name, gym.City, gym.IsActive) = (input.Name.Trim(), input.City.Trim(), input.IsActive);
        await db.SaveChangesAsync(ct);
        return ToDto(gym);
    }

    public async Task<WallDto> CreateWallAsync(WallInput input, CancellationToken ct)
    {
        if (!await db.Gyms.AnyAsync(g => g.Id == input.GymId, ct))
            throw Validation.Error(nameof(input.GymId), "This gym does not exist.");

        var wall = new Wall
        {
            GymId = input.GymId, Name = input.Name.Trim(), SortOrder = input.SortOrder, IsActive = input.IsActive,
        };
        db.Walls.Add(wall);
        await db.SaveChangesAsync(ct);
        return ToDto(wall);
    }

    public async Task<WallDto> UpdateWallAsync(Guid id, WallInput input, CancellationToken ct)
    {
        var wall = await db.Walls.SingleOrDefaultAsync(w => w.Id == id, ct)
            ?? throw new NotFoundException("Wall not found.");
        if (wall.GymId != input.GymId)
            throw Validation.Error(nameof(input.GymId), "A wall cannot move to another gym.");

        (wall.Name, wall.SortOrder, wall.IsActive) = (input.Name.Trim(), input.SortOrder, input.IsActive);
        await db.SaveChangesAsync(ct);
        return ToDto(wall);
    }

    public async Task<ProblemDto> CreateProblemAsync(ProblemInput input, CancellationToken ct)
    {
        await EnsureWallExistsAsync(input.WallId, ct);
        var problem = new Problem
        {
            WallId = input.WallId,
            Name = Normalize(input.Name),
            Grade = input.Grade,
            Color = input.Color.Trim(),
            SetterName = input.SetterName.Trim(),
            DateSet = input.DateSet,
        };
        db.Problems.Add(problem);
        await db.SaveChangesAsync(ct);
        return await GetProblemAsync(problem.Id, ct);
    }

    /// <summary>Regrading changes only the problem. Climbs keep the grade they were logged with.</summary>
    public async Task<ProblemDto> UpdateProblemAsync(Guid id, ProblemInput input, CancellationToken ct)
    {
        var problem = await FindProblemAsync(id, ct);
        await EnsureWallExistsAsync(input.WallId, ct);
        problem.WallId = input.WallId;
        problem.Name = Normalize(input.Name);
        problem.Grade = input.Grade;
        problem.Color = input.Color.Trim();
        problem.SetterName = input.SetterName.Trim();
        problem.DateSet = input.DateSet;
        await db.SaveChangesAsync(ct);
        return await GetProblemAsync(id, ct);
    }

    public async Task<ProblemDto> ArchiveProblemAsync(Guid id, CancellationToken ct)
    {
        (await FindProblemAsync(id, ct)).Archive(clock.GetUtcNow());
        await db.SaveChangesAsync(ct);
        return await GetProblemAsync(id, ct);
    }

    /// <summary>A wall reset strips every problem at once.</summary>
    public async Task<WallResetResult> ResetWallAsync(Guid wallId, CancellationToken ct)
    {
        if (!await db.Walls.AnyAsync(w => w.Id == wallId, ct))
            throw new NotFoundException("Wall not found.");

        var now = clock.GetUtcNow();
        return new WallResetResult(await db.Problems
            .Where(p => p.WallId == wallId && p.ArchivedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.ArchivedAt, now).SetProperty(p => p.UpdatedAt, now), ct));
    }

    private async Task EnsureWallExistsAsync(Guid wallId, CancellationToken ct)
    {
        if (!await db.Walls.AnyAsync(w => w.Id == wallId, ct))
            throw Validation.Error(nameof(ProblemInput.WallId), "This wall does not exist.");
    }

    private async Task<Problem> FindProblemAsync(Guid id, CancellationToken ct) =>
        await db.Problems.SingleOrDefaultAsync(p => p.Id == id, ct) ?? throw new NotFoundException("Problem not found.");

    private Task<ProblemDto> GetProblemAsync(Guid id, CancellationToken ct) =>
        db.Problems.Where(p => p.Id == id).Select(GymService.ToDto).SingleAsync(ct);

    private static string? Normalize(string? name) => string.IsNullOrWhiteSpace(name) ? null : name.Trim();

    private static GymDto ToDto(Gym g) => new(g.Id, g.Name, g.City, g.IsActive);

    private static WallDto ToDto(Wall w) => new(w.Id, w.GymId, w.Name, w.SortOrder, w.IsActive);
}
