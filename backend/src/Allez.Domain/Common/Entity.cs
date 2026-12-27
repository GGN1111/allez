namespace Allez.Domain.Common;

public abstract class Entity : IAuditable
{
    /// <summary>UUIDv7: unique without a database round trip, and time-ordered so indexes stay compact.</summary>
    public Guid Id { get; init; } = Guid.CreateVersion7();
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
