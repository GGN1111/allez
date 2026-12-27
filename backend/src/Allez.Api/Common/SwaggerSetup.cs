using System.Reflection;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Allez.Api.Common;

public static class SwaggerSetup
{
    public static IServiceCollection AddSwagger(this IServiceCollection services) =>
        services.AddEndpointsApiExplorer().AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo { Title = "Allez! API", Version = "v1" });
            options.SupportNonNullableReferenceTypes();
            options.UseAllOfToExtendReferenceSchemas(); // Lets a reference to another schema be nullable.
            options.SchemaFilter<RequiredPropertiesFilter>();
            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "Paste the accessToken from /auth/login.",
            });
            options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("Bearer", document)] = [],
            });
        });

    /// <summary>
    /// Marks every non-nullable property without a default as required. The generated TypeScript then has
    /// "grade: number" rather than "grade?: number".
    /// </summary>
    private sealed class RequiredPropertiesFilter : ISchemaFilter
    {
        private readonly NullabilityInfoContext _nullability = new();

        public void Apply(IOpenApiSchema schema, SchemaFilterContext context)
        {
            if (schema is not OpenApiSchema { Properties: { Count: > 0 } properties } target
                || context.Type.Assembly.GetName().Name?.StartsWith("Allez.", StringComparison.Ordinal) != true)
                return;

            var optional = context.Type.GetConstructors()
                .SelectMany(c => c.GetParameters())
                .Where(p => p.HasDefaultValue)
                .Select(p => p.Name)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            foreach (var property in context.Type.GetProperties())
            {
                var name = properties.Keys.FirstOrDefault(
                    k => k.Equals(property.Name, StringComparison.OrdinalIgnoreCase));
                if (name is null || optional.Contains(property.Name)
                    || _nullability.Create(property).ReadState != NullabilityState.NotNull)
                    continue;
                (target.Required ??= new HashSet<string>()).Add(name);
            }
        }
    }
}
