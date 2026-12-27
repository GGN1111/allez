using FluentValidation;

namespace Allez.Api.Common;

public static class ValidationExtensions
{
    /// <summary>Runs the FluentValidation validator for the request body before the handler.</summary>
    public static RouteHandlerBuilder Validate<T>(this RouteHandlerBuilder builder) where T : class =>
        builder
            .AddEndpointFilter(async (context, next) =>
            {
                var validator = context.HttpContext.RequestServices.GetRequiredService<IValidator<T>>();
                await validator.ValidateAndThrowAsync(
                    context.Arguments.OfType<T>().Single(), context.HttpContext.RequestAborted);
                return await next(context);
            })
            .ProducesValidationProblem();
}
