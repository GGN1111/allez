namespace Allez.Domain.Common;

/// <summary>Timestamps are stamped by the DbContext on save, always in UTC.</summary>
public interface IAuditable
{
    DateTimeOffset CreatedAt { get; set; }
    DateTimeOffset UpdatedAt { get; set; }
}
