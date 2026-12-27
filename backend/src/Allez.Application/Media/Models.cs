using System.Text.Json.Serialization;
using Allez.Domain.Media;

namespace Allez.Application.Media;

public sealed record UploadRequest(Guid ClimbId, string ContentType, long SizeBytes, bool IsPublic);

/// <summary>PUT the file to UploadUrl with this Content-Type header, then call complete.</summary>
public sealed record UploadTicket(Guid MediaId, string UploadUrl, string ContentType, DateTimeOffset ExpiresAt);

/// <summary>Url is temporary, so fetch the list again instead of storing it.</summary>
public sealed record MediaDto(
    Guid Id, Guid ClimbId, string ContentType, bool IsPublic, string Url, string ClimberName, DateTimeOffset CreatedAt);

public sealed record ReportInput(string Reason);

public enum ReportDecision { Dismiss, RemoveMedia }

public sealed record ReportResolution([property: JsonRequired] ReportDecision Decision);

/// <summary>Url is null once the media has been removed.</summary>
public sealed record ReportDto(
    Guid Id, Guid MediaId, string? Url, string ContentType, string Reason, ReportStatus Status, DateTimeOffset CreatedAt);
