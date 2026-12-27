using Allez.Domain.Media;
using Allez.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Allez.Infrastructure.Persistence.Configurations;

public sealed class BetaMediaConfiguration : IEntityTypeConfiguration<BetaMedia>
{
    public void Configure(EntityTypeBuilder<BetaMedia> builder)
    {
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.ContentType).HasMaxLength(50);
        builder.Property(m => m.Status).HasConversion<string>().HasMaxLength(20);
        builder.Ignore(m => m.ObjectKey);
        // Matches Climb's filter: media disappears together with its climb.
        builder.HasQueryFilter(m => m.Climb.DeletedAt == null);
        builder.HasOne(m => m.Climb).WithMany().HasForeignKey(m => m.ClimbId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
        // Cleanup scans for rows that are not in a final state.
        builder.HasIndex(m => m.Status);
    }
}

public sealed class MediaReportConfiguration : IEntityTypeConfiguration<MediaReport>
{
    public void Configure(EntityTypeBuilder<MediaReport> builder)
    {
        builder.Property(r => r.Id).ValueGeneratedNever();
        builder.Property(r => r.Reason).HasMaxLength(500);
        // Two admins deciding at once: the second gets a conflict instead of overwriting the first.
        builder.Property(r => r.Status).HasConversion<string>().HasMaxLength(20).IsConcurrencyToken();
        builder.HasOne(r => r.Media).WithMany().HasForeignKey(r => r.MediaId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(r => r.ReporterId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(r => r.ResolvedById)
            .OnDelete(DeleteBehavior.SetNull);
        builder.HasIndex(r => new { r.MediaId, r.ReporterId }).IsUnique();
        builder.HasIndex(r => new { r.Status, r.CreatedAt });
    }
}
