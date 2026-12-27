using Allez.Application.Media;
using Allez.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Allez.Infrastructure.Identity;

public sealed class UserNames(AppDbContext db) : IUserNames
{
    public Task<Dictionary<Guid, string>> GetAsync(IReadOnlyCollection<Guid> userIds, CancellationToken ct) =>
        db.Users.Where(u => userIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, u => u.DisplayName, ct);
}
