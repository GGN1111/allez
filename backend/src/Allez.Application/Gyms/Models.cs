using System.Text.Json.Serialization;

namespace Allez.Application.Gyms;

public sealed record GymInput(string Name, string City, bool IsActive = true);

public sealed record GymDto(Guid Id, string Name, string City, bool IsActive);

public sealed record WallInput(Guid GymId, string Name, int SortOrder, bool IsActive = true);

public sealed record WallDto(Guid Id, Guid GymId, string Name, int SortOrder, bool IsActive);

/// <summary>Grade is required explicitly: an omitted number would otherwise be saved as V0.</summary>
public sealed record ProblemInput(
    Guid WallId,
    string? Name,
    [property: JsonRequired] short Grade,
    string Color,
    string SetterName,
    DateOnly DateSet);

public sealed record ProblemDto(
    Guid Id,
    string ShortCode,
    string? Name,
    short Grade,
    string Color,
    string SetterName,
    DateOnly DateSet,
    DateTimeOffset? ArchivedAt,
    Guid WallId,
    string WallName,
    Guid GymId,
    string GymName);

public sealed record WallResetResult(int ArchivedCount);
