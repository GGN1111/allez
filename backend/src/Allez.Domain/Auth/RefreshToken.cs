using Allez.Domain.Common;

namespace Allez.Domain.Auth;

/// <summary>
/// A single-use refresh token. Each login starts a family; every rotation adds a token to it.
/// Seeing a spent token again suggests theft, so the whole family is then revoked.
/// </summary>
public sealed class RefreshToken : Entity
{
    /// <summary>
    /// Two browser tabs may refresh with the same token at once. The loser is refused,
    /// but within this window it is not treated as theft.
    /// </summary>
    public static readonly TimeSpan ReuseLeeway = TimeSpan.FromSeconds(10);

    private RefreshToken() { }

    public Guid UserId { get; private init; }
    public Guid FamilyId { get; private init; }

    /// <summary>Only the hash is stored, so a database leak does not expose usable tokens.</summary>
    public string TokenHash { get; private init; } = "";
    public DateTimeOffset ExpiresAt { get; private init; }
    public DateTimeOffset? RevokedAt { get; private set; }

    public static RefreshToken StartFamily(Guid userId, string tokenHash, DateTimeOffset expiresAt) =>
        new() { UserId = userId, FamilyId = Guid.CreateVersion7(), TokenHash = tokenHash, ExpiresAt = expiresAt };

    public bool IsActive(DateTimeOffset now) => RevokedAt is null && now < ExpiresAt;

    public bool IsSuspiciousReuse(DateTimeOffset now) => RevokedAt is { } revokedAt && now - revokedAt > ReuseLeeway;

    public RefreshToken Rotate(string newTokenHash, DateTimeOffset now, DateTimeOffset newExpiresAt)
    {
        if (!IsActive(now))
            throw new InvalidOperationException("Only an active refresh token can be rotated.");

        RevokedAt = now;
        return new() { UserId = UserId, FamilyId = FamilyId, TokenHash = newTokenHash, ExpiresAt = newExpiresAt };
    }
}
