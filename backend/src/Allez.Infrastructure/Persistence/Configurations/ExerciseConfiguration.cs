using Allez.Domain.Logs;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using static Allez.Domain.Logs.ExerciseCategory;
using static Allez.Domain.Logs.TrackingType;

namespace Allez.Infrastructure.Persistence.Configurations;

public sealed class ExerciseConfiguration : IEntityTypeConfiguration<Exercise>
{
    public void Configure(EntityTypeBuilder<Exercise> builder)
    {
        builder.Property(e => e.Id).ValueGeneratedNever();
        builder.Property(e => e.Name).HasMaxLength(100);
        builder.Property(e => e.Category).HasConversion<string>().HasMaxLength(20);
        builder.Property(e => e.TrackingType).HasConversion<string>().HasMaxLength(20);
        builder.HasIndex(e => e.Name).IsUnique();

        // Append only. The number becomes the id, which logged sets refer to.
        builder.HasData(
            Seed(1, "Pull-up", Pull, WeightAndReps),
            Seed(2, "Chin-up", Pull, WeightAndReps),
            Seed(3, "Barbell row", Pull, WeightAndReps),
            Seed(4, "Dumbbell row", Pull, WeightAndReps),
            Seed(5, "Lat pulldown", Pull, WeightAndReps),
            Seed(6, "Lock-off hold", Pull, WeightAndDuration),
            Seed(7, "Push-up", Push, Reps),
            Seed(8, "Bench press", Push, WeightAndReps),
            Seed(9, "Overhead press", Push, WeightAndReps),
            Seed(10, "Dip", Push, WeightAndReps),
            Seed(11, "Squat", Legs, WeightAndReps),
            Seed(12, "Deadlift", Legs, WeightAndReps),
            Seed(13, "Lunge", Legs, WeightAndReps),
            Seed(14, "Pistol squat", Legs, WeightAndReps),
            Seed(15, "Calf raise", Legs, WeightAndReps),
            Seed(16, "Plank", Core, Duration),
            Seed(17, "Hanging leg raise", Core, Reps),
            Seed(18, "Front lever hold", Core, Duration),
            Seed(19, "Ab wheel rollout", Core, Reps),
            Seed(20, "Hangboard, half crimp", Fingers, WeightAndDuration),
            Seed(21, "Hangboard, open hand", Fingers, WeightAndDuration),
            Seed(22, "Campus board ladder", Fingers, Reps));
    }

    private static Exercise Seed(int number, string name, ExerciseCategory category, TrackingType tracking) => new()
    {
        Id = Guid.Parse($"0198a000-0000-7000-8000-0000000010{number:D2}"),
        Name = name,
        Category = category,
        TrackingType = tracking,
    };
}
