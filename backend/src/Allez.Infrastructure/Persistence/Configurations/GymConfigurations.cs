using Allez.Domain.Gyms;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Allez.Infrastructure.Persistence.Configurations;

public sealed class GymConfiguration : IEntityTypeConfiguration<Gym>
{
    public void Configure(EntityTypeBuilder<Gym> builder)
    {
        builder.Property(g => g.Id).ValueGeneratedNever();
        builder.Property(g => g.Name).HasMaxLength(100);
        builder.Property(g => g.City).HasMaxLength(100);
    }
}

public sealed class WallConfiguration : IEntityTypeConfiguration<Wall>
{
    public void Configure(EntityTypeBuilder<Wall> builder)
    {
        builder.Property(w => w.Id).ValueGeneratedNever();
        builder.Property(w => w.Name).HasMaxLength(100);
        builder.HasOne(w => w.Gym).WithMany().HasForeignKey(w => w.GymId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ProblemConfiguration : IEntityTypeConfiguration<Problem>
{
    public void Configure(EntityTypeBuilder<Problem> builder)
    {
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.Name).HasMaxLength(100);
        builder.Property(p => p.Color).HasMaxLength(30);
        builder.Property(p => p.SetterName).HasMaxLength(100);
        builder.Property(p => p.ShortCode).HasMaxLength(Problem.ShortCodeLength);
        builder.HasIndex(p => p.ShortCode).IsUnique();
        // Named, because EF would otherwise treat a second index on WallId as the same one.
        builder.HasIndex(p => p.WallId, "IX_Problems_WallId");
        builder.HasIndex(p => p.WallId, "IX_Problems_WallId_Active").HasFilter("\"ArchivedAt\" IS NULL");
        builder.HasOne(p => p.Wall).WithMany().HasForeignKey(p => p.WallId).OnDelete(DeleteBehavior.Restrict);
    }
}
