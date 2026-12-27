using Allez.Domain.Auth;
using Allez.Domain.Gyms;
using Allez.Domain.Logs;
using Allez.Domain.Media;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Allez.Application.Common;

public interface IAppDbContext
{
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<Gym> Gyms { get; }
    DbSet<Wall> Walls { get; }
    DbSet<Problem> Problems { get; }

    // Deleted rows are filtered out of these four unless a query calls IgnoreQueryFilters.
    DbSet<ClimbingSession> ClimbingSessions { get; }
    DbSet<Climb> Climbs { get; }
    DbSet<Workout> Workouts { get; }
    DbSet<WorkoutSet> WorkoutSets { get; }
    DbSet<Exercise> Exercises { get; }
    DbSet<BetaMedia> BetaMedia { get; }
    DbSet<MediaReport> MediaReports { get; }
    DbSet<UserSyncState> UserSyncStates { get; }

    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct);

    /// <summary>
    /// Increments and returns the user's change counter. The row stays locked until the current transaction ends.
    /// </summary>
    Task<long> NextSyncVersionAsync(Guid userId, CancellationToken ct);
}
