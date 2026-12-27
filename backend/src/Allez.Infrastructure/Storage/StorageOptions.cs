using System.ComponentModel.DataAnnotations;

namespace Allez.Infrastructure.Storage;

public sealed class StorageOptions
{
    public const string Section = "Storage";

    /// <summary>Where the API reaches storage, for example http://storage:9000 inside Docker.</summary>
    [Required, Url] public string ServiceUrl { get; init; } = "";

    /// <summary>Where browsers and phones reach it. The host is part of the signature, so it must be exact.</summary>
    [Required, Url] public string PublicUrl { get; init; } = "";
    [Required] public string AccessKey { get; init; } = "";
    [Required] public string SecretKey { get; init; } = "";
    [Required] public string Bucket { get; init; } = "";
    [Required] public string Region { get; init; } = "";

    /// <summary>For local development. In production the bucket is created with its own access policy.</summary>
    public bool CreateBucketOnStartup { get; init; }
}
