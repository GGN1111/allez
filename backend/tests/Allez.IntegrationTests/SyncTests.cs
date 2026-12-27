using System.Net;
using Allez.Application.Logs;
using Allez.Application.Sync;
using Allez.Domain.Logs;

namespace Allez.IntegrationTests;

public class SyncTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly DateTimeOffset T0 = new(2026, 12, 1, 10, 0, 0, TimeSpan.Zero);

    private static SyncChange<SessionData> Session(Guid id, DateTimeOffset at, string? notes = null) =>
        new(id, at, false, new SessionData(null, new DateOnly(2026, 12, 1), 60, notes));

    private static SyncChange<ClimbData> Climb(Guid id, Guid sessionId, DateTimeOffset at, int attempts = 2) =>
        new(id, at, false, new ClimbData(sessionId, null, 4, null, attempts, ClimbResult.Redpoint, null));

    private static Task<SyncResponse> SyncAsync(HttpClient client, long cursor, SyncChanges? changes = null) =>
        client.SendAsync<SyncResponse>(HttpMethod.Post, "/api/v1/sync", new SyncRequest(cursor, changes));

    [Fact]
    public async Task Offline_changes_reach_another_device_once()
    {
        var phone = await factory.CreateUserClientAsync(); // one account, used as two devices
        var (sessionId, climbId) = (Guid.CreateVersion7(), Guid.CreateVersion7());

        var push = await SyncAsync(phone, 0,
            new([Session(sessionId, T0, "Offline")], [Climb(climbId, sessionId, T0)]));
        var tablet = await SyncAsync(phone, 0);
        var nothingNew = await SyncAsync(phone, tablet.Cursor);

        Assert.All(push.Results, r => Assert.Equal(SyncStatus.Applied, r.Status));
        Assert.Equal(Session(sessionId, T0, "Offline"), Assert.Single(tablet.Changes.Sessions!));
        Assert.Equal(Climb(climbId, sessionId, T0), Assert.Single(tablet.Changes.Climbs!));
        Assert.Empty(nothingNew.Changes.Sessions!);
        Assert.Empty(nothingNew.Changes.Climbs!);
    }

    [Fact]
    public async Task Resending_a_change_has_no_further_effect()
    {
        var client = await factory.CreateUserClientAsync();
        // Finer than PostgreSQL's microseconds, as a .NET or high-resolution client could send.
        var changes = new SyncChanges([Session(Guid.CreateVersion7(), T0.AddTicks(7))]);

        var first = await SyncAsync(client, 0, changes);
        var retry = await SyncAsync(client, 0, changes);

        Assert.Equal(SyncStatus.Applied, first.Results.Single().Status);
        Assert.Equal(SyncStatus.Stale, retry.Results.Single().Status);
        Assert.Single(retry.Changes.Sessions!);
    }

    [Fact]
    public async Task Last_edit_wins_and_the_loser_gets_the_winning_copy()
    {
        var client = await factory.CreateUserClientAsync();
        var id = Guid.CreateVersion7();
        await SyncAsync(client, 0, new([Session(id, T0)]));
        var newer = await SyncAsync(client, 0, new([Session(id, T0.AddMinutes(5), "Newer")]));

        // This device is up to date, so without special care the winning copy would not be sent.
        var older = await SyncAsync(client, newer.Cursor, new([Session(id, T0.AddMinutes(1), "Older")]));

        Assert.Equal(SyncStatus.Stale, older.Results.Single().Status);
        Assert.Equal("Newer", Assert.Single(older.Changes.Sessions!).Data!.Notes);
    }

    [Fact]
    public async Task A_deletion_beats_a_newer_edit_and_takes_the_climbs_with_it()
    {
        var client = await factory.CreateUserClientAsync();
        var (sessionId, climbId, lateClimbId) = (Guid.CreateVersion7(), Guid.CreateVersion7(), Guid.CreateVersion7());
        var created = await SyncAsync(client, 0, new([Session(sessionId, T0)], [Climb(climbId, sessionId, T0)]));

        await SyncAsync(client, 0, new([new(sessionId, T0.AddMinutes(1), true, null)]));
        var late = await SyncAsync(client, created.Cursor,
            new([Session(sessionId, T0.AddHours(1), "Too late")], [Climb(lateClimbId, sessionId, T0.AddHours(1))]));

        Assert.Equal(SyncStatus.Stale, late.Results.Single(r => r.Id == sessionId).Status);
        Assert.Equal(SyncError.ParentMissing, late.Results.Single(r => r.Id == lateClimbId).Error);
        var session = Assert.Single(late.Changes.Sessions!);
        var climb = Assert.Single(late.Changes.Climbs!);
        Assert.True(session is { Deleted: true, Data: null });
        Assert.True(climb is { Deleted: true, Data: null } && climb.Id == climbId);
    }

    [Fact]
    public async Task One_bad_row_does_not_block_the_others()
    {
        var client = await factory.CreateUserClientAsync();
        var (good, bad, orphan) = (Guid.CreateVersion7(), Guid.CreateVersion7(), Guid.CreateVersion7());

        var response = await SyncAsync(client, 0, new(
            [Session(good, T0)],
            [Climb(bad, good, T0, attempts: 0), Climb(orphan, Guid.CreateVersion7(), T0)]));

        Assert.Equal(SyncStatus.Applied, response.Results.Single(r => r.Id == good).Status);
        Assert.Equal(SyncError.Invalid, response.Results.Single(r => r.Id == bad).Error);
        Assert.Equal(SyncError.ParentMissing, response.Results.Single(r => r.Id == orphan).Error);
        Assert.Empty(response.Changes.Climbs!);
    }

    [Fact]
    public async Task A_fast_clock_does_not_win_forever()
    {
        var client = await factory.CreateUserClientAsync();
        var id = Guid.CreateVersion7();
        await SyncAsync(client, 0, new([Session(id, DateTimeOffset.UtcNow.AddYears(1), "From the future")]));

        var edit = await SyncAsync(client, 0, new([Session(id, DateTimeOffset.UtcNow, "Now")]));

        Assert.Equal(SyncStatus.Applied, edit.Results.Single().Status);
    }

    [Fact]
    public async Task Another_users_id_is_refused_and_their_data_is_untouched()
    {
        var owner = await factory.CreateUserClientAsync();
        var stranger = await factory.CreateUserClientAsync();
        var (sessionId, climbId) = (Guid.CreateVersion7(), Guid.CreateVersion7());
        await SyncAsync(owner, 0, new([Session(sessionId, T0, "Mine")]));

        var overwrite = await SyncAsync(stranger, 0, new([Session(sessionId, T0.AddDays(1), "Stolen")]));
        var delete = await SyncAsync(stranger, 0, new([new(sessionId, T0.AddDays(1), true, null)]));
        var attach = await SyncAsync(stranger, 0, new(Climbs: [Climb(climbId, sessionId, T0)]));

        Assert.Equal(SyncError.IdUnavailable, overwrite.Results.Single().Error);
        Assert.Equal(SyncError.IdUnavailable, delete.Results.Single().Error);
        Assert.Equal(SyncError.ParentMissing, attach.Results.Single().Error);
        Assert.Empty(attach.Changes.Sessions!);
        Assert.Equal("Mine", Assert.Single((await SyncAsync(owner, 0)).Changes.Sessions!).Data!.Notes);
    }

    [Fact]
    public async Task Web_edits_reach_the_phone()
    {
        var client = await factory.CreateUserClientAsync();
        var id = Guid.CreateVersion7();
        var phone = await SyncAsync(client, 0, new([Session(id, T0)]));

        await client.SendAsync<SessionDetail>(
            HttpMethod.Put, $"/api/v1/sessions/{id}", Session(id, T0, "Edited on the web").Data);

        var pull = await SyncAsync(client, phone.Cursor);
        Assert.Equal("Edited on the web", Assert.Single(pull.Changes.Sessions!).Data!.Notes);
    }

    [Fact]
    public async Task Parallel_syncs_lose_nothing()
    {
        var client = await factory.CreateUserClientAsync();
        var ids = Enumerable.Range(0, 20).Select(_ => Guid.CreateVersion7()).ToList();

        // Follow the cursor while other devices write, as a phone would.
        var writes = Task.WhenAll(ids.Select(id => SyncAsync(client, 0, new([Session(id, T0)]))));
        var seen = new HashSet<Guid>();
        long cursor = 0;
        bool done;
        do
        {
            done = writes.IsCompleted;
            var pull = await SyncAsync(client, cursor);
            seen.UnionWith(pull.Changes.Sessions!.Select(s => s.Id));
            cursor = pull.Cursor;
        } while (!done);

        await writes;
        Assert.True(seen.SetEquals(ids));
    }

    [Fact]
    public async Task A_cursor_from_before_a_database_reset_downloads_everything()
    {
        var client = await factory.CreateUserClientAsync();
        await SyncAsync(client, 0, new([Session(Guid.CreateVersion7(), T0)]));

        var response = await SyncAsync(client, 9999);

        Assert.Single(response.Changes.Sessions!);
        Assert.True(response.Cursor < 9999);
    }

    [Fact]
    public async Task Oversized_batches_are_refused()
    {
        var client = await factory.CreateUserClientAsync();
        var changes = Enumerable.Range(0, SyncChanges.MaxCount + 1).Select(_ => Session(Guid.CreateVersion7(), T0));

        var response = await client.SendRawAsync(
            HttpMethod.Post, "/api/v1/sync", new SyncRequest(0, new SyncChanges([.. changes])));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
