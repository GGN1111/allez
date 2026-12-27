using System.Net;
using Allez.Application.Common;
using Allez.Application.Logs;
using Allez.Domain.Logs;

namespace Allez.IntegrationTests;

public class LogTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly SessionData Session = new(null, new DateOnly(2027, 1, 4), 90, "Felt strong");
    private static readonly ClimbInput Redpoint = new(null, 5, "Blue", 3, ClimbResult.Redpoint, null);

    [Fact]
    public async Task Session_and_climbs_can_be_created_edited_and_deleted()
    {
        var client = await factory.CreateUserClientAsync();
        var session = await client.SendAsync<SessionDetail>(HttpMethod.Post, "/api/v1/sessions", Session);
        var url = $"/api/v1/sessions/{session.Id}";
        var climb = await client.SendAsync<ClimbDto>(HttpMethod.Post, url + "/climbs", Redpoint);
        await client.SendAsync<ClimbDto>(
            HttpMethod.Post, url + "/climbs", Redpoint with { Grade = 7, Result = ClimbResult.Project });

        await client.SendAsync<ClimbDto>(HttpMethod.Put, $"/api/v1/climbs/{climb.Id}", Redpoint with { Grade = 6 });
        await client.SendAsync<SessionDetail>(HttpMethod.Put, url, Session with { Notes = null });

        var summary = Assert.Single(
            (await client.SendAsync<PagedResult<SessionSummary>>(HttpMethod.Get, "/api/v1/sessions")).Items);
        Assert.Equal((2, 1, (short?)6), (summary.ClimbCount, summary.SendCount, summary.TopGrade));
        Assert.Null((await client.SendAsync<SessionDetail>(HttpMethod.Get, url)).Notes);

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync($"/api/v1/climbs/{climb.Id}")).StatusCode);
    }

    [Fact]
    public async Task Workout_and_sets_can_be_created_edited_and_deleted()
    {
        var client = await factory.CreateUserClientAsync();
        var exercise = (await client.SendAsync<List<ExerciseDto>>(HttpMethod.Get, "/api/v1/exercises"))
            .Single(e => e.Name == "Pull-up");
        var workout = await client.SendAsync<WorkoutDetail>(
            HttpMethod.Post, "/api/v1/workouts", new WorkoutData(new DateOnly(2027, 1, 4), "Pull day", null));
        var url = $"/api/v1/workouts/{workout.Id}";
        var input = new WorkoutSetInput(exercise.Id, 1, 5, 12.5m, null, 8.5m);

        var set = await client.SendAsync<WorkoutSetDto>(HttpMethod.Post, url + "/sets", input);
        await client.SendAsync<WorkoutSetDto>(HttpMethod.Put, $"/api/v1/workout-sets/{set.Id}", input with { Reps = 6 });

        var saved = Assert.Single((await client.SendAsync<WorkoutDetail>(HttpMethod.Get, url)).Sets);
        Assert.Equal(set with { Reps = 6 }, saved);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/v1/workout-sets/{set.Id}")).StatusCode);
        Assert.Empty((await client.SendAsync<WorkoutDetail>(HttpMethod.Get, url)).Sets);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task Users_cannot_touch_each_others_logs()
    {
        var owner = await factory.CreateUserClientAsync();
        var stranger = await factory.CreateUserClientAsync();
        var session = await owner.SendAsync<SessionDetail>(HttpMethod.Post, "/api/v1/sessions", Session);
        var url = $"/api/v1/sessions/{session.Id}";
        var climb = await owner.SendAsync<ClimbDto>(HttpMethod.Post, url + "/climbs", Redpoint);

        HttpResponseMessage[] responses =
        [
            await stranger.GetAsync(url),
            await stranger.SendRawAsync(HttpMethod.Put, url, Session),
            await stranger.DeleteAsync(url),
            await stranger.SendRawAsync(HttpMethod.Post, url + "/climbs", Redpoint),
            await stranger.SendRawAsync(HttpMethod.Put, $"/api/v1/climbs/{climb.Id}", Redpoint),
            await stranger.DeleteAsync($"/api/v1/climbs/{climb.Id}"),
        ];

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.NotFound, r.StatusCode));
        Assert.Single((await owner.SendAsync<SessionDetail>(HttpMethod.Get, url)).Climbs);
    }

    [Fact]
    public async Task Invalid_logs_are_refused()
    {
        var client = await factory.CreateUserClientAsync();
        var session = await client.SendAsync<SessionDetail>(HttpMethod.Post, "/api/v1/sessions", Session);
        var climbsUrl = $"/api/v1/sessions/{session.Id}/climbs";

        HttpResponseMessage[] responses =
        [
            await client.SendRawAsync(HttpMethod.Post, "/api/v1/sessions", Session with { GymId = Guid.NewGuid() }),
            await client.SendRawAsync(HttpMethod.Post, climbsUrl, Redpoint with { Result = ClimbResult.Flash }),
            await client.SendRawAsync(HttpMethod.Post, climbsUrl, Redpoint with { ProblemId = Guid.NewGuid() }),
            await client.SendRawAsync(HttpMethod.Post, climbsUrl, new { grade = 1, attempts = 1, result = "Nope" }),
        ];

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode));
    }
}
