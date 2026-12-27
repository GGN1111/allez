using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using Allez.Application.Common;
using Allez.Domain.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Allez.Application.Auth;

public sealed class RefreshTokenService(IAppDbContext db, TimeProvider clock, IOptions<JwtOptions> options)
    : IRefreshTokenService
{
    private const string InvalidToken = "The refresh token is invalid or has expired.";

    public async Task<IssuedRefreshToken> IssueAsync(Guid userId, CancellationToken ct)
    {
        var now = clock.GetUtcNow();
        await db.RefreshTokens.Where(t => t.UserId == userId && t.ExpiresAt < now).ExecuteDeleteAsync(ct);

        var raw = NewRawToken();
        var token = RefreshToken.StartFamily(userId, Hash(raw), ExpiryFrom(now));
        db.RefreshTokens.Add(token);
        await db.SaveChangesAsync(ct);
        return new IssuedRefreshToken(userId, raw, token.ExpiresAt);
    }

    public async Task<IssuedRefreshToken> RotateAsync(string rawToken, CancellationToken ct)
    {
        var now = clock.GetUtcNow();
        var hash = Hash(rawToken);
        var current = await db.RefreshTokens.SingleOrDefaultAsync(t => t.TokenHash == hash, ct)
            ?? throw new UnauthorizedException(InvalidToken);

        if (!current.IsActive(now))
        {
            if (current.IsSuspiciousReuse(now))
                await RevokeFamilyAsync(current.FamilyId, now, ct);
            throw new UnauthorizedException(InvalidToken);
        }

        var raw = NewRawToken();
        var next = current.Rotate(Hash(raw), now, ExpiryFrom(now));
        db.RefreshTokens.Add(next);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            // RevokedAt is a concurrency token, so only one of several parallel requests can spend it.
            throw new UnauthorizedException(InvalidToken);
        }

        return new IssuedRefreshToken(current.UserId, raw, next.ExpiresAt);
    }

    public async Task RevokeAsync(string rawToken, CancellationToken ct)
    {
        var hash = Hash(rawToken);
        var token = await db.RefreshTokens.AsNoTracking().SingleOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (token is not null)
            await RevokeFamilyAsync(token.FamilyId, clock.GetUtcNow(), ct);
    }

    private Task<int> RevokeFamilyAsync(Guid familyId, DateTimeOffset now, CancellationToken ct) =>
        db.RefreshTokens
            .Where(t => t.FamilyId == familyId && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.RevokedAt, now)
                .SetProperty(t => t.UpdatedAt, now), ct);

    private DateTimeOffset ExpiryFrom(DateTimeOffset now) => now.AddDays(options.Value.RefreshTokenDays);

    private static string NewRawToken() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));

    // A fast hash is fine here: the input is 256 random bits, not a guessable password.
    private static string Hash(string raw) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw)));
}
