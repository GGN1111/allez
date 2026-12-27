using Allez.Domain.Common;
using Allez.Domain.Logs;
using Allez.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Allez.Infrastructure.Persistence.Configurations;

public abstract class SyncedEntityConfiguration<T> : IEntityTypeConfiguration<T> where T : SyncedEntity
{
    public virtual void Configure(EntityTypeBuilder<T> builder)
    {
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.UserId, x.SyncVersion });
        builder.HasQueryFilter(x => x.DeletedAt == null);
    }
}

public sealed class ClimbingSessionConfiguration : SyncedEntityConfiguration<ClimbingSession>
{
    public override void Configure(EntityTypeBuilder<ClimbingSession> builder)
    {
        base.Configure(builder);
        builder.Property(s => s.Notes).HasMaxLength(2000);
        builder.HasIndex(s => new { s.UserId, s.LocalDate });
        builder.HasOne(s => s.Gym).WithMany().HasForeignKey(s => s.GymId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ClimbConfiguration : SyncedEntityConfiguration<Climb>
{
    public override void Configure(EntityTypeBuilder<Climb> builder)
    {
        base.Configure(builder);
        builder.Property(c => c.Color).HasMaxLength(30);
        builder.Property(c => c.Notes).HasMaxLength(2000);
        builder.Property(c => c.Result).HasConversion<string>().HasMaxLength(20);
        builder.HasOne(c => c.Session).WithMany(s => s.Climbs).HasForeignKey(c => c.SessionId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(c => c.Problem).WithMany().HasForeignKey(c => c.ProblemId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class WorkoutConfiguration : SyncedEntityConfiguration<Workout>
{
    public override void Configure(EntityTypeBuilder<Workout> builder)
    {
        base.Configure(builder);
        builder.Property(w => w.Title).HasMaxLength(100);
        builder.Property(w => w.Notes).HasMaxLength(2000);
        builder.HasIndex(w => new { w.UserId, w.LocalDate });
    }
}

public sealed class WorkoutSetConfiguration : SyncedEntityConfiguration<WorkoutSet>
{
    public override void Configure(EntityTypeBuilder<WorkoutSet> builder)
    {
        base.Configure(builder);
        builder.Property(s => s.WeightKg).HasPrecision(6, 2);
        builder.Property(s => s.Rpe).HasPrecision(3, 1);
        builder.HasOne(s => s.Workout).WithMany(w => w.Sets).HasForeignKey(s => s.WorkoutId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(s => s.Exercise).WithMany().HasForeignKey(s => s.ExerciseId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class UserSyncStateConfiguration : IEntityTypeConfiguration<UserSyncState>
{
    public void Configure(EntityTypeBuilder<UserSyncState> builder)
    {
        builder.HasKey(s => s.UserId);
        builder.HasOne<ApplicationUser>().WithOne().HasForeignKey<UserSyncState>(s => s.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
