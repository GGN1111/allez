namespace Allez.Application.Media;

public sealed record StoredObject(long SizeBytes, string ContentType);

/// <summary>Any S3-compatible store.</summary>
public interface IMediaStorage
{
    /// <summary>A URL that accepts one PUT of exactly this type and size.</summary>
    string CreateUploadUrl(string key, string contentType, long sizeBytes, DateTimeOffset expiresAt);
    string CreateDownloadUrl(string key, DateTimeOffset expiresAt);

    /// <summary>Returns null when the object does not exist.</summary>
    Task<StoredObject?> FindAsync(string key, CancellationToken ct);

    /// <summary>Succeeds when the object is already gone.</summary>
    Task DeleteAsync(string key, CancellationToken ct);
}
