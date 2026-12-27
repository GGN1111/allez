using System.Security.Cryptography;
using Allez.Domain.Common;

namespace Allez.Domain.Gyms;

/// <summary>A set boulder problem. Archived when it comes off the wall, never deleted, because climbs refer to it.</summary>
public sealed class Problem : Entity
{
    public const int ShortCodeLength = 8;

    // No 0/O or 1/I/L, so a code can be typed from a damaged label.
    private const string ShortCodeAlphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

    public required Guid WallId { get; set; }
    public Wall Wall { get; private init; } = null!;
    public string? Name { get; set; }
    public required short Grade { get; set; }
    public required string Color { get; set; }
    public required string SetterName { get; set; }
    public required DateOnly DateSet { get; set; }
    public DateTimeOffset? ArchivedAt { get; private set; }

    /// <summary>Printed in the QR code, so it never changes.</summary>
    public string ShortCode { get; private init; } = RandomNumberGenerator.GetString(ShortCodeAlphabet, ShortCodeLength);

    /// <summary>Archiving twice keeps the original date.</summary>
    public void Archive(DateTimeOffset now) => ArchivedAt ??= now;
}
