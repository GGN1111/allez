using FluentValidation;

namespace Allez.Application.Media;

public sealed class UploadRequestValidator : AbstractValidator<UploadRequest>
{
    private const long Megabyte = 1024 * 1024;

    // An allowlist, so nobody can store HTML or scripts and serve them from our storage domain.
    private static readonly Dictionary<string, long> MaxBytesByType = new()
    {
        ["image/jpeg"] = 10 * Megabyte,
        ["image/png"] = 10 * Megabyte,
        ["image/webp"] = 10 * Megabyte,
        ["video/mp4"] = 100 * Megabyte,
        ["video/quicktime"] = 100 * Megabyte,
    };

    public UploadRequestValidator()
    {
        RuleFor(x => x.ClimbId).NotEmpty();
        RuleFor(x => x.ContentType).Must(t => t is not null && MaxBytesByType.ContainsKey(t))
            .WithMessage($"Use one of: {string.Join(", ", MaxBytesByType.Keys)}.");
        RuleFor(x => x.SizeBytes).GreaterThan(0);
        RuleFor(x => x.SizeBytes)
            .Must((request, size) => size <= MaxBytesByType[request.ContentType])
            .When(x => x.ContentType is not null && MaxBytesByType.ContainsKey(x.ContentType))
            .WithMessage("Images can be up to 10 MB and videos up to 100 MB.");
    }
}

public sealed class ReportInputValidator : AbstractValidator<ReportInput>
{
    public ReportInputValidator() => RuleFor(x => x.Reason).NotEmpty().MaximumLength(500);
}
