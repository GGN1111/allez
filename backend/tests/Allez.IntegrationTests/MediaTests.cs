using System.Net;
using System.Net.Http.Headers;
using Allez.Application.Common;
using Allez.Application.Gyms;
using Allez.Application.Logs;
using Allez.Application.Media;
using Allez.Domain.Logs;
using Allez.Domain.Media;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Allez.IntegrationTests;

/// <summary>Uploads and downloads go to real S3-compatible storage through the presigned URLs.</summary>
public class MediaTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly HttpClient Storage = new();
    private static readonly byte[] File = [.. Enumerable.Range(0, 2000).Select(i => (byte)i)];

    private sealed record Setup(HttpClient Admin, HttpClient Owner, Guid ProblemId, Guid SessionId, Guid ClimbId);

    private async Task<Setup> CreateClimbAsync()
    {
        var admin = await factory.CreateAdminClientAsync();
        var owner = await factory.CreateUserClientAsync();
        var gym = await admin.SendAsync<GymDto>(HttpMethod.Post, "/api/v1/admin/gyms", new GymInput("Hall", "Manila"));
        var wall = await admin.SendAsync<WallDto>(HttpMethod.Post, "/api/v1/admin/walls", new WallInput(gym.Id, "Cave", 1));
        var problem = await admin.SendAsync<ProblemDto>(HttpMethod.Post, "/api/v1/admin/problems",
            new ProblemInput(wall.Id, null, 5, "Red", "Sam", new DateOnly(2026, 12, 1)));
        var session = await owner.SendAsync<SessionDetail>(HttpMethod.Post, "/api/v1/sessions",
            new SessionData(gym.Id, new DateOnly(2026, 12, 2), null, null));
        var climb = await owner.SendAsync<ClimbDto>(HttpMethod.Post, $"/api/v1/sessions/{session.Id}/climbs",
            new ClimbInput(problem.Id, 5, null, 1, ClimbResult.Flash, null));
        return new Setup(admin, owner, problem.Id, session.Id, climb.Id);
    }

    private static Task<UploadTicket> RequestAsync(Setup setup, bool isPublic = true) =>
        setup.Owner.SendAsync<UploadTicket>(HttpMethod.Post, "/api/v1/media/upload-url",
            new UploadRequest(setup.ClimbId, "video/mp4", File.Length, isPublic));

    private static async Task<HttpStatusCode> PutAsync(UploadTicket ticket, byte[] body, string type = "video/mp4")
    {
        var content = new ByteArrayContent(body);
        content.Headers.ContentType = new MediaTypeHeaderValue(type);
        return (await Storage.PutAsync(ticket.UploadUrl, content)).StatusCode;
    }

    private static async Task<MediaDto> UploadAsync(Setup setup, bool isPublic = true)
    {
        var ticket = await RequestAsync(setup, isPublic);
        Assert.Equal(HttpStatusCode.OK, await PutAsync(ticket, File));
        return await setup.Owner.SendAsync<MediaDto>(HttpMethod.Post, $"/api/v1/media/{ticket.MediaId}/complete");
    }

    private static Task<List<MediaDto>> PublicBetaAsync(Setup setup) =>
        setup.Admin.SendAsync<List<MediaDto>>(HttpMethod.Get, $"/api/v1/problems/{setup.ProblemId}/media");

    private async Task CleanUpAsync()
    {
        await using var scope = factory.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<MediaCleanup>().RunAsync(default);
    }

    [Fact]
    public async Task Uploaded_beta_can_be_watched_by_other_climbers()
    {
        var setup = await CreateClimbAsync();

        var media = await UploadAsync(setup);

        var beta = Assert.Single(await PublicBetaAsync(setup));
        Assert.Equal((media.Id, "Alex"), (beta.Id, beta.ClimberName));
        Assert.Equal(File, await Storage.GetByteArrayAsync(beta.Url));
        // Without a signature the file is private.
        Assert.Equal(HttpStatusCode.Forbidden, (await Storage.GetAsync(beta.Url.Split('?')[0])).StatusCode);
    }

    [Fact]
    public async Task Private_media_is_visible_only_to_its_owner()
    {
        var setup = await CreateClimbAsync();
        var media = await UploadAsync(setup, isPublic: false);
        var url = $"/api/v1/climbs/{setup.ClimbId}/media";

        Assert.Empty(await PublicBetaAsync(setup));
        Assert.Equal(media.Id, Assert.Single(await setup.Owner.SendAsync<List<MediaDto>>(HttpMethod.Get, url)).Id);
        Assert.Equal(HttpStatusCode.NotFound, (await setup.Admin.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await setup.Admin.SendRawAsync(
            HttpMethod.Post, $"/api/v1/media/{media.Id}/report", new ReportInput("Guessing ids"))).StatusCode);
    }

    [Fact]
    public async Task Upload_url_accepts_only_the_declared_type_and_size()
    {
        var ticket = await RequestAsync(await CreateClimbAsync());

        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(ticket, File, "text/html"));
        Assert.Equal(HttpStatusCode.Forbidden, await PutAsync(ticket, [.. File, .. File]));
        Assert.Equal(HttpStatusCode.OK, await PutAsync(ticket, File));
    }

    [Fact]
    public async Task Completing_requires_the_file_to_be_in_storage()
    {
        var setup = await CreateClimbAsync();
        var ticket = await RequestAsync(setup);
        var url = $"/api/v1/media/{ticket.MediaId}/complete";

        var tooEarly = await setup.Owner.PostAsync(url, null);
        var stranger = await setup.Admin.PostAsync(url, null);

        Assert.Equal(HttpStatusCode.Conflict, tooEarly.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, stranger.StatusCode);
        Assert.Empty(await PublicBetaAsync(setup));
        await PutAsync(ticket, File);
        await setup.Owner.SendAsync<MediaDto>(HttpMethod.Post, url);
        await setup.Owner.SendAsync<MediaDto>(HttpMethod.Post, url); // a retry after a lost response
    }

    [Fact]
    public async Task Upholding_a_report_hides_the_media_and_settles_all_its_reports()
    {
        var setup = await CreateClimbAsync();
        var media = await UploadAsync(setup);
        var url = $"/api/v1/media/{media.Id}/report";
        var second = await factory.CreateUserClientAsync();
        foreach (var client in new[] { setup.Admin, second, second }) // the repeat must not add a third report
            Assert.Equal(HttpStatusCode.NoContent,
                (await client.SendRawAsync(HttpMethod.Post, url, new ReportInput("Not climbing"))).StatusCode);

        async Task<List<ReportDto>> OpenReportsAsync() => [.. (await setup.Admin.SendAsync<PagedResult<ReportDto>>(
            HttpMethod.Get, "/api/v1/admin/reports?pageSize=100")).Items.Where(r => r.MediaId == media.Id)];
        var open = await OpenReportsAsync();
        Assert.Equal(2, open.Count);
        Assert.All(open, r => Assert.NotNull(r.Url));

        var resolveUrl = $"/api/v1/admin/reports/{open[0].Id}/resolve";
        var remove = new ReportResolution(ReportDecision.RemoveMedia);
        Assert.Equal(HttpStatusCode.Forbidden, (await second.SendRawAsync(HttpMethod.Post, resolveUrl, remove)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,
            (await setup.Admin.SendRawAsync(HttpMethod.Post, resolveUrl, remove)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,
            (await setup.Admin.SendRawAsync(HttpMethod.Post, resolveUrl, remove)).StatusCode);

        Assert.Empty(await OpenReportsAsync());
        Assert.Empty(await PublicBetaAsync(setup));
    }

    [Fact]
    public async Task Dismissing_a_report_keeps_the_media()
    {
        var setup = await CreateClimbAsync();
        var media = await UploadAsync(setup);
        await setup.Admin.SendRawAsync(HttpMethod.Post, $"/api/v1/media/{media.Id}/report", new ReportInput("Dislike"));
        var report = (await setup.Admin.SendAsync<PagedResult<ReportDto>>(
            HttpMethod.Get, "/api/v1/admin/reports?pageSize=100")).Items.Single(r => r.MediaId == media.Id);

        var response = await setup.Admin.SendRawAsync(HttpMethod.Post, $"/api/v1/admin/reports/{report.Id}/resolve",
            new ReportResolution(ReportDecision.Dismiss));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Single(await PublicBetaAsync(setup));
    }

    [Fact]
    public async Task Cleanup_deletes_files_of_removed_media_deleted_climbs_and_abandoned_uploads_only()
    {
        var setup = await CreateClimbAsync();
        var (removed, kept) = (await UploadAsync(setup), await UploadAsync(setup));
        var (abandoned, recent) = (await RequestAsync(setup), await RequestAsync(setup));
        var other = await CreateClimbAsync();
        var orphaned = await UploadAsync(other);
        await setup.Owner.DeleteAsync($"/api/v1/media/{removed.Id}");
        await other.Owner.DeleteAsync($"/api/v1/sessions/{other.SessionId}");
        await factory.WithDbAsync(db => db.BetaMedia.Where(m => m.Id == abandoned.MediaId).ExecuteUpdateAsync(
            s => s.SetProperty(m => m.CreatedAt, DateTimeOffset.UtcNow - MediaCleanup.AbandonedAfter * 2)));
        Assert.Empty(await PublicBetaAsync(other)); // hidden before any cleanup runs

        await CleanUpAsync();

        await factory.WithDbAsync(async db =>
        {
            async Task<MediaStatus> StatusAsync(Guid id) =>
                (await db.BetaMedia.IgnoreQueryFilters().SingleAsync(m => m.Id == id)).Status;
            Assert.Equal(MediaStatus.Purged, await StatusAsync(removed.Id));
            Assert.Equal(MediaStatus.Purged, await StatusAsync(orphaned.Id));
            Assert.Equal(MediaStatus.Purged, await StatusAsync(abandoned.MediaId));
            Assert.Equal(MediaStatus.Pending, await StatusAsync(recent.MediaId));
        });
        Assert.Equal(HttpStatusCode.NotFound, (await Storage.GetAsync(removed.Url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Storage.GetAsync(orphaned.Url)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Storage.GetAsync(kept.Url)).StatusCode);
    }
}
