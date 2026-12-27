using System.Text.Json;
using Allez.Application.Common;
using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Allez.Api.Common;

/// <summary>Turns every exception into an RFC 9457 ProblemDetails response.</summary>
public sealed class GlobalExceptionHandler(IProblemDetailsService problems, ILogger<GlobalExceptionHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        var problem = exception switch
        {
            ValidationException e => new HttpValidationProblemDetails(ToErrors(e)) { Status = 400 },
            BadHttpRequestException e => new ProblemDetails
            {
                Status = e.StatusCode,
                Detail = "The request is malformed.",
            },
            UnauthorizedException e => new ProblemDetails { Status = 401, Detail = e.Message },
            NotFoundException e => new ProblemDetails { Status = 404, Detail = e.Message },
            ConflictException e => new ProblemDetails { Status = 409, Detail = e.Message },
            DbUpdateConcurrencyException => new ProblemDetails
            {
                Status = 409,
                Detail = "This was changed by another request. Reload and try again.",
            },
            // Never leak internals. The traceId in the response links to the log entry.
            _ => new ProblemDetails { Status = 500, Detail = "An unexpected error occurred." },
        };

        if (problem.Status == 500)
            logger.LogError(exception, "Unhandled exception for {Method} {Path}",
                context.Request.Method, context.Request.Path);

        context.Response.StatusCode = problem.Status!.Value;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails = problem,
        });
    }

    private static Dictionary<string, string[]> ToErrors(ValidationException exception) =>
        exception.Errors
            .GroupBy(e => JsonNamingPolicy.CamelCase.ConvertName(e.PropertyName))
            .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
}
