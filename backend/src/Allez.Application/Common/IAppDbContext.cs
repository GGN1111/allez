using Allez.Domain.Auth;
using Allez.Domain.Gyms;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Common;

public interface IAppDbContext
{
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<Gym> Gyms { get; }
    DbSet<Wall> Walls { get; }
    DbSet<Problem> Problems { get; }
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}
