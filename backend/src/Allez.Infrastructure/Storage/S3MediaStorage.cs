using System.Net;
using Allez.Application.Media;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Amazon.S3.Util;
using Microsoft.Extensions.Options;

namespace Allez.Infrastructure.Storage;

public sealed class S3MediaStorage : IMediaStorage, IDisposable
{
    private readonly StorageOptions _options;
    private readonly AmazonS3Client _client;
    private readonly AmazonS3Client _urlSigner;

    public S3MediaStorage(IOptions<StorageOptions> options)
    {
        _options = options.Value;
        _client = CreateClient(_options.ServiceUrl);
        _urlSigner = CreateClient(_options.PublicUrl); // Signs locally and never connects.
    }

    public string CreateUploadUrl(string key, string contentType, long sizeBytes, DateTimeOffset expiresAt)
    {
        var request = NewUrlRequest(key, HttpVerb.PUT, expiresAt);
        request.ContentType = contentType;
        request.Headers.ContentLength = sizeBytes; // Signed too, so a larger file is refused.
        return _urlSigner.GetPreSignedURL(request);
    }

    public string CreateDownloadUrl(string key, DateTimeOffset expiresAt) =>
        _urlSigner.GetPreSignedURL(NewUrlRequest(key, HttpVerb.GET, expiresAt));

    public async Task<StoredObject?> FindAsync(string key, CancellationToken ct)
    {
        try
        {
            var metadata = await _client.GetObjectMetadataAsync(_options.Bucket, key, ct);
            return new StoredObject(metadata.ContentLength, metadata.Headers.ContentType);
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public Task DeleteAsync(string key, CancellationToken ct) => _client.DeleteObjectAsync(_options.Bucket, key, ct);

    public async Task EnsureBucketExistsAsync()
    {
        if (!await AmazonS3Util.DoesS3BucketExistV2Async(_client, _options.Bucket))
            await _client.PutBucketAsync(_options.Bucket);
    }

    public void Dispose()
    {
        _client.Dispose();
        _urlSigner.Dispose();
    }

    private GetPreSignedUrlRequest NewUrlRequest(string key, HttpVerb verb, DateTimeOffset expiresAt) => new()
    {
        BucketName = _options.Bucket,
        Key = key,
        Verb = verb,
        Expires = expiresAt.UtcDateTime,
        Protocol = _options.PublicUrl.StartsWith("https:", StringComparison.OrdinalIgnoreCase)
            ? Protocol.HTTPS
            : Protocol.HTTP,
    };

    private AmazonS3Client CreateClient(string url) => new(
        new BasicAWSCredentials(_options.AccessKey, _options.SecretKey),
        new AmazonS3Config
        {
            ServiceURL = url,
            AuthenticationRegion = _options.Region,
            ForcePathStyle = true, // S3-compatible servers rarely support a subdomain per bucket.
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
        });
}
