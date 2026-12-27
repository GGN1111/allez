using Allez.Domain.Gyms;
using Allez.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Allez.Infrastructure.Persistence.Configurations;

public sealed class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> builder)
    {
        builder.ToTable("Users");
        builder.Property(u => u.DisplayName).HasMaxLength(50);
        builder.HasOne<Gym>().WithMany().HasForeignKey(u => u.HomeGymId).OnDelete(DeleteBehavior.SetNull);
    }
}
