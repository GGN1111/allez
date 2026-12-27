using Allez.Application.Logs;
using Allez.Application.Sync;
using Allez.Domain.Logs;

namespace Allez.UnitTests;

public class LogValidatorTests
{
    private static readonly Guid Id = Guid.NewGuid();

    [Theory]
    [InlineData(1, ClimbResult.Flash, 4, true)]
    [InlineData(2, ClimbResult.Flash, 4, false)]
    [InlineData(1, ClimbResult.Redpoint, 4, true)]
    [InlineData(0, ClimbResult.Project, 4, false)]
    [InlineData(1, ClimbResult.Project, -1, true)]
    [InlineData(1, ClimbResult.Project, -2, false)]
    [InlineData(1, ClimbResult.Project, 18, false)]
    public void Climb(int attempts, ClimbResult result, short grade, bool valid) =>
        Assert.Equal(valid, new ClimbDataValidator()
            .Validate(new ClimbData(Id, null, grade, null, attempts, result, null)).IsValid);

    [Theory]
    [InlineData(5, null, true)]
    [InlineData(null, 30, true)]
    [InlineData(null, null, false)]
    [InlineData(0, 30, false)]
    public void Workout_set_needs_reps_or_a_duration(int? reps, int? seconds, bool valid) =>
        Assert.Equal(valid, new WorkoutSetDataValidator()
            .Validate(new WorkoutSetData(Id, Id, 0, reps, 20, seconds, 8)).IsValid);

    [Fact]
    public void Session_date_is_required() =>
        Assert.False(new SessionDataValidator().Validate(new SessionData(null, default, null, null)).IsValid);

    [Fact]
    public void Sync_request_limits_the_batch_and_refuses_missing_rows()
    {
        var validator = new SyncRequestValidator();
        SyncRequest Request(params SyncChange<WorkoutData>[] changes) => new(0, new SyncChanges(Workouts: changes));
        var change = new SyncChange<WorkoutData>(Id, default, true, null);

        Assert.True(validator.Validate(new SyncRequest(0, null)).IsValid);
        Assert.True(validator.Validate(Request([.. Enumerable.Repeat(change, SyncChanges.MaxCount)])).IsValid);
        Assert.False(validator.Validate(Request([.. Enumerable.Repeat(change, SyncChanges.MaxCount + 1)])).IsValid);
        Assert.False(validator.Validate(Request([null!])).IsValid);
        Assert.False(validator.Validate(Request(change with { Id = Guid.Empty })).IsValid);
    }
}
