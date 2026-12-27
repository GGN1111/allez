namespace Allez.Application.Media;

/// <summary>Display names for a set of users. Accounts live in Identity, outside this layer.</summary>
public interface IUserNames
{
    Task<Dictionary<Guid, string>> GetAsync(IReadOnlyCollection<Guid> userIds, CancellationToken ct);
}
