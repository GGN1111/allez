using Allez.Domain.Auth;
using Microsoft.EntityFrameworkCore;

namespace Allez.Application.Common;

public interface IAppDbContext
{
    DbSet<RefreshToken> RefreshTokens { get; }
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}
