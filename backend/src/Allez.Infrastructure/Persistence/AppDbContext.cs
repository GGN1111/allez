using Allez.Application.Common;
using Allez.Domain.Auth;
using Allez.Domain.Common;
using Allez.Domain.Gyms;
using Allez.Domain.Logs;
using Allez.Domain.Media;
using Allez.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Allez.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options, TimeProvider clock)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options), IAppDbContext
{
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Gym> Gyms => Set<Gym>();
    public DbSet<Wall> Walls => Set<Wall>();
    public DbSet<Problem> Problems => Set<Problem>();
    public DbSet<ClimbingSession> ClimbingSessions => Set<ClimbingSession>();
    public DbSet<Climb> Climbs => Set<Climb>();
    public DbSet<Workout> Workouts => Set<Workout>();
    public DbSet<WorkoutSet> WorkoutSets => Set<WorkoutSet>();
    public DbSet<Exercise> Exercises => Set<Exercise>();
    public DbSet<BetaMedia> BetaMedia => Set<BetaMedia>();
    public DbSet<MediaReport> MediaReports => Set<MediaReport>();
    public DbSet<UserSyncState> UserSyncStates => Set<UserSyncState>();

    public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct) =>
        Database.BeginTransactionAsync(ct);

    public async Task<long> NextSyncVersionAsync(Guid userId, CancellationToken ct) =>
        (await Database.SqlQuery<long>($"""
            INSERT INTO "UserSyncStates" ("UserId", "LastVersion") VALUES ({userId}, 1)
            ON CONFLICT ("UserId") DO UPDATE SET "LastVersion" = "UserSyncStates"."LastVersion" + 1
            RETURNING "LastVersion" AS "Value"
            """).ToListAsync(ct)).Single();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Drop Identity's "AspNet" table prefix.
        builder.Entity<IdentityRole<Guid>>().ToTable("Roles");
        builder.Entity<IdentityUserRole<Guid>>().ToTable("UserRoles");
        builder.Entity<IdentityUserClaim<Guid>>().ToTable("UserClaims");
        builder.Entity<IdentityUserLogin<Guid>>().ToTable("UserLogins");
        builder.Entity<IdentityUserToken<Guid>>().ToTable("UserTokens");
        builder.Entity<IdentityRoleClaim<Guid>>().ToTable("RoleClaims");
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken ct = default)
    {
        StampAuditFields();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, ct);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        StampAuditFields();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    private void StampAuditFields()
    {
        var now = clock.GetUtcNow();
        foreach (var entry in ChangeTracker.Entries<IAuditable>())
        {
            if (entry.State == EntityState.Added)
                entry.Entity.CreatedAt = now;
            if (entry.State is EntityState.Added or EntityState.Modified)
                entry.Entity.UpdatedAt = now;
        }
    }
}
