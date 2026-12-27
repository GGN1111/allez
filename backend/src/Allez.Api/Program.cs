using Allez.Api.Common;
using Allez.Api.Endpoints;
using Allez.Application;
using Allez.Infrastructure;
using Allez.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure()
    .AddJwtAuth()
    .AddRateLimits()
    .AddJson()
    .AddSwagger()
    .AddProblemDetails()
    .AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages(); // Gives bodiless 401, 403, 404 and 429 responses a ProblemDetails body.

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapHealthChecks("/health");
app.MapAuthEndpoints();
app.MapProfileEndpoints();
app.MapGymEndpoints();
app.MapLogEndpoints();
app.MapAnalyticsEndpoints();
app.MapMediaEndpoints();
app.MapAdminEndpoints();

await app.Services.InitializeDatabaseAsync(app.Configuration);
await app.RunAsync();
