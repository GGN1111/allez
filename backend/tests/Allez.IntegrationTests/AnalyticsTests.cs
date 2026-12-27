using System.Net;
using Allez.Application.Analytics;
using Allez.Application.Logs;
using Allez.Application.Sync;
using Allez.Domain.Logs;

namespace Allez.IntegrationTests;

public class AnalyticsTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/v1/analytics";
    private static readonly DateOnly Monday = new(2026, 11, 2);

    /// <summary>Two sessions in week one, none in week two, one session and one workout in week three.</summary>
    private async Task<HttpClient> CreateClimberWithLogsAsync()
    {
        var client = await factory.CreateUserClientAsync();
        var exercise = (await client.SendAsync<List<ExerciseDto>>(HttpMethod.Get, "/api/v1/exercises"))[0].Id;
        var sessions = Enumerable.Range(0, 3).Select(_ => Guid.CreateVersion7()).ToArray();
        var (workout, deleted) = (Guid.CreateVersion7(), Guid.CreateVersion7());

        await client.SendAsync<SyncResponse>(HttpMethod.Post, "/api/v1/sync", new SyncRequest(0, new SyncChanges(
            [
                New(sessions[0], new SessionData(null, Monday, 60, null)),
                New(sessions[1], new SessionData(null, Monday.AddDays(6), 60, null)),
                New(sessions[2], new SessionData(null, Monday.AddDays(14), 60, null)),
            ],
            [
                New(Guid.CreateVersion7(), Climb(sessions[0], 3, 1, ClimbResult.Flash)),
                New(Guid.CreateVersion7(), Climb(sessions[0], 5, 4, ClimbResult.Redpoint)),
                New(Guid.CreateVersion7(), Climb(sessions[1], 5, 7, ClimbResult.Project)),
                New(Guid.CreateVersion7(), Climb(sessions[2], 5, 1, ClimbResult.Flash)),
                New(deleted, Climb(sessions[2], 9, 1, ClimbResult.Flash)),
            ],
            [New(workout, new WorkoutData(Monday.AddDays(15), null, null))],
            [
                New(Guid.CreateVersion7(), new WorkoutSetData(workout, exercise, 1, 5, 20.5m, null, null)),
                New(Guid.CreateVersion7(), new WorkoutSetData(workout, exercise, 2, null, 10, 30, null)),
            ])));
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/v1/climbs/{deleted}")).StatusCode);
        return client;
    }

    private static SyncChange<T> New<T>(Guid id, T data) where T : class =>
        new(id, DateTimeOffset.UtcNow, false, data);

    private static ClimbData Climb(Guid session, short grade, int attempts, ClimbResult result) =>
        new(session, null, grade, null, attempts, result, null);

    [Fact]
    public async Task Pyramid_counts_sends_by_grade_and_ignores_projects_and_deleted_climbs()
    {
        var client = await CreateClimberWithLogsAsync();

        var all = await client.SendAsync<List<GradeSends>>(HttpMethod.Get, $"{Url}/grade-pyramid");
        var firstWeek = await client.SendAsync<List<GradeSends>>(
            HttpMethod.Get, $"{Url}/grade-pyramid?from={Monday:yyyy-MM-dd}&to={Monday.AddDays(6):yyyy-MM-dd}");

        Assert.Equal([new(5, 1, 1), new(3, 1, 0)], all);
        Assert.Equal([new(5, 0, 1), new(3, 1, 0)], firstWeek);
    }

    [Fact]
    public async Task Send_rate_is_reported_overall_and_by_grade()
    {
        var client = await CreateClimberWithLogsAsync();

        var report = await client.SendAsync<SendRateReport>(HttpMethod.Get, $"{Url}/send-rate");

        Assert.Equal(new SendRate(4, 3, 2, 0.75, 0.5), report.Overall);
        Assert.Equal([3, 5], report.ByGrade.Select(g => g.Grade));
        Assert.Equal(2d / 3, report.ByGrade[1].Rate.SendShare, precision: 10);
    }

    [Fact]
    public async Task Volume_lists_every_week_including_empty_ones()
    {
        var client = await CreateClimberWithLogsAsync();

        // Starting mid-week still counts the whole first week.
        var weeks = await client.SendAsync<List<WeeklyVolume>>(
            HttpMethod.Get, $"{Url}/volume?from={Monday.AddDays(2):yyyy-MM-dd}&to={Monday.AddDays(20):yyyy-MM-dd}");

        Assert.Equal(
        [
            new(Monday, 2, 3, 12, 0, 0, 0),
            new(Monday.AddDays(7), 0, 0, 0, 0, 0, 0),
            new(Monday.AddDays(14), 1, 1, 1, 1, 2, 102.5m),
        ], weeks);
    }

    [Fact]
    public async Task Streak_uses_the_local_date_from_the_client()
    {
        var client = await CreateClimberWithLogsAsync();

        var during = await client.SendAsync<StreakReport>(
            HttpMethod.Get, $"{Url}/streaks?today={Monday.AddDays(20):yyyy-MM-dd}");
        var later = await client.SendAsync<StreakReport>(
            HttpMethod.Get, $"{Url}/streaks?today={Monday.AddDays(28):yyyy-MM-dd}");

        Assert.Equal(new StreakReport(1, 1), during);
        Assert.Equal(new StreakReport(0, 1), later);
    }

    [Fact]
    public async Task New_user_gets_empty_reports()
    {
        var client = await factory.CreateUserClientAsync();

        Assert.Empty(await client.SendAsync<List<GradeSends>>(HttpMethod.Get, $"{Url}/grade-pyramid"));
        Assert.Equal(new SendRate(0, 0, 0, 0, 0),
            (await client.SendAsync<SendRateReport>(HttpMethod.Get, $"{Url}/send-rate")).Overall);
        Assert.Equal(12, (await client.SendAsync<List<WeeklyVolume>>(HttpMethod.Get, $"{Url}/volume")).Count);
        Assert.Equal(new StreakReport(0, 0), await client.SendAsync<StreakReport>(HttpMethod.Get, $"{Url}/streaks"));
    }

    [Theory]
    [InlineData("/grade-pyramid?from=2026-02-01&to=2026-01-01")]
    [InlineData("/volume?from=2020-01-01&to=2026-01-01")]
    [InlineData("/volume?to=0001-01-01")]
    [InlineData("/streaks?today=0001-01-01")]
    [InlineData("/send-rate?from=yesterday")]
    public async Task Bad_ranges_are_refused(string path)
    {
        var client = await factory.CreateUserClientAsync();

        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(Url + path)).StatusCode);
    }
}
