using Allez.Domain.Common;

namespace Allez.Domain.Gyms;

public sealed class Gym : Entity
{
    public required string Name { get; set; }
    public required string City { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class Wall : Entity
{
    public required Guid GymId { get; init; }
    public Gym Gym { get; private init; } = null!;
    public required string Name { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}
