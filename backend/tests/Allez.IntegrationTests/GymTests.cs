using System.Net;
using Allez.Application.Auth;
using Allez.Application.Common;
using Allez.Application.Gyms;

namespace Allez.IntegrationTests;

public class GymTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly DateOnly Today = new(2027, 1, 4);

    private static ProblemInput NewProblem(Guid wallId, short grade = 4) =>
        new(wallId, "Slab Dance", grade, "Yellow", "Sam", Today);

    private static async Task<(GymDto Gym, WallDto Wall)> CreateGymAsync(HttpClient admin)
    {
        var gym = await admin.SendAsync<GymDto>(HttpMethod.Post, "/api/v1/admin/gyms", new GymInput("Boulder Hall", "Manila"));
        var wall = await admin.SendAsync<WallDto>(
            HttpMethod.Post, "/api/v1/admin/walls", new WallInput(gym.Id, "Slab", 1));
        return (gym, wall);
    }

    [Fact]
    public async Task Climber_sees_a_problem_until_it_is_archived()
    {
        var admin = await factory.CreateAdminClientAsync();
        var climber = await factory.CreateUserClientAsync();
        var (gym, wall) = await CreateGymAsync(admin);
        var problem = await admin.SendAsync<ProblemDto>(HttpMethod.Post, "/api/v1/admin/problems", NewProblem(wall.Id));
        var listUrl = $"/api/v1/gyms/{gym.Id}/problems";

        Assert.Equal(problem, Assert.Single(await climber.SendAsync<List<ProblemDto>>(HttpMethod.Get, listUrl)));

        await admin.SendAsync<ProblemDto>(HttpMethod.Post, $"/api/v1/admin/problems/{problem.Id}/archive");

        Assert.Empty(await climber.SendAsync<List<ProblemDto>>(HttpMethod.Get, listUrl));
        // The label on the wall still resolves, in any letter case.
        var scanned = await climber.SendAsync<ProblemDto>(
            HttpMethod.Get, $"/api/v1/problems/by-code/{problem.ShortCode.ToLowerInvariant()}");
        Assert.NotNull(scanned.ArchivedAt);
    }

    [Fact]
    public async Task Resetting_a_wall_archives_only_its_active_problems()
    {
        var admin = await factory.CreateAdminClientAsync();
        var (gym, wall) = await CreateGymAsync(admin);
        var other = await admin.SendAsync<WallDto>(
            HttpMethod.Post, "/api/v1/admin/walls", new WallInput(gym.Id, "Cave", 2));
        foreach (var wallId in new[] { wall.Id, wall.Id, other.Id })
            await admin.SendAsync<ProblemDto>(HttpMethod.Post, "/api/v1/admin/problems", NewProblem(wallId));

        var url = $"/api/v1/admin/walls/{wall.Id}/reset";
        Assert.Equal(2, (await admin.SendAsync<WallResetResult>(HttpMethod.Post, url)).ArchivedCount);
        Assert.Equal(0, (await admin.SendAsync<WallResetResult>(HttpMethod.Post, url)).ArchivedCount);

        var active = await admin.SendAsync<PagedResult<ProblemDto>>(
            HttpMethod.Get, $"/api/v1/admin/problems?gymId={gym.Id}&archived=false");
        Assert.Equal(other.Id, Assert.Single(active.Items).WallId);
    }

    [Fact]
    public async Task Admin_problem_list_is_paged()
    {
        var admin = await factory.CreateAdminClientAsync();
        var (gym, wall) = await CreateGymAsync(admin);
        for (short grade = 0; grade < 3; grade++)
            await admin.SendAsync<ProblemDto>(HttpMethod.Post, "/api/v1/admin/problems", NewProblem(wall.Id, grade));

        var url = $"/api/v1/admin/problems?gymId={gym.Id}&pageSize=2&page=";
        var first = await admin.SendAsync<PagedResult<ProblemDto>>(HttpMethod.Get, url + 1);
        var second = await admin.SendAsync<PagedResult<ProblemDto>>(HttpMethod.Get, url + 2);

        Assert.Equal((3, 2, 1), (first.Total, first.Items.Count, second.Items.Count));
        Assert.Equal(3, first.Items.Concat(second.Items).DistinctBy(p => p.Id).Count());
    }

    [Fact]
    public async Task Inactive_gyms_are_hidden_from_climbers()
    {
        var admin = await factory.CreateAdminClientAsync();
        var climber = await factory.CreateUserClientAsync();
        var (gym, _) = await CreateGymAsync(admin);

        await admin.SendAsync<GymDto>(
            HttpMethod.Put, $"/api/v1/admin/gyms/{gym.Id}", new GymInput(gym.Name, gym.City, IsActive: false));

        Assert.DoesNotContain(await climber.SendAsync<List<GymDto>>(HttpMethod.Get, "/api/v1/gyms"), g => g.Id == gym.Id);
        Assert.Equal(HttpStatusCode.NotFound, (await climber.GetAsync($"/api/v1/gyms/{gym.Id}/problems")).StatusCode);
    }

    [Fact]
    public async Task Climbers_cannot_manage_gyms()
    {
        var climber = await factory.CreateUserClientAsync();

        var response = await climber.SendRawAsync(HttpMethod.Post, "/api/v1/admin/gyms", new GymInput("Mine", "Now"));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Bad_problem_input_is_refused()
    {
        var admin = await factory.CreateAdminClientAsync();
        var (_, wall) = await CreateGymAsync(admin);
        object[] bodies =
        [
            NewProblem(Guid.NewGuid()),
            NewProblem(wall.Id, grade: 18),
            new { wallId = wall.Id, color = "Red", setterName = "Sam", dateSet = "2027-01-04" }, // no grade
            new { wallId = wall.Id, grade = 1, color = "Red\0", setterName = "Sam", dateSet = "2027-01-04" },
        ];

        foreach (var body in bodies)
        {
            var response = await admin.SendRawAsync(HttpMethod.Post, "/api/v1/admin/problems", body);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
    }

    [Fact]
    public async Task Home_gym_can_be_set_and_cleared_but_must_exist()
    {
        var (gym, _) = await CreateGymAsync(await factory.CreateAdminClientAsync());
        var climber = await factory.CreateUserClientAsync();

        var set = await climber.SendAsync<UserInfo>(HttpMethod.Put, "/api/v1/me", new UpdateProfileRequest("Alex", gym.Id));
        var cleared = await climber.SendAsync<UserInfo>(HttpMethod.Put, "/api/v1/me", new UpdateProfileRequest("Alex", null));
        var missing = await climber.SendRawAsync(
            HttpMethod.Put, "/api/v1/me", new UpdateProfileRequest("Alex", Guid.NewGuid()));

        Assert.Equal(gym.Id, set.HomeGymId);
        Assert.Null(cleared.HomeGymId);
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
    }
}
