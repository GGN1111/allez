using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Allez.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLogs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClimbingSessions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    GymId = table.Column<Guid>(type: "uuid", nullable: true),
                    LocalDate = table.Column<DateOnly>(type: "date", nullable: false),
                    DurationMinutes = table.Column<int>(type: "integer", nullable: true),
                    Notes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientUpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    SyncVersion = table.Column<long>(type: "bigint", nullable: false),
                    DeletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClimbingSessions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClimbingSessions_Gyms_GymId",
                        column: x => x.GymId,
                        principalTable: "Gyms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ClimbingSessions_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Exercises",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Category = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    TrackingType = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Exercises", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "UserSyncStates",
                columns: table => new
                {
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    LastVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserSyncStates", x => x.UserId);
                    table.ForeignKey(
                        name: "FK_UserSyncStates_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Workouts",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    LocalDate = table.Column<DateOnly>(type: "date", nullable: false),
                    Title = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    Notes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientUpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    SyncVersion = table.Column<long>(type: "bigint", nullable: false),
                    DeletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Workouts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Workouts_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Climbs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    SessionId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProblemId = table.Column<Guid>(type: "uuid", nullable: true),
                    Grade = table.Column<short>(type: "smallint", nullable: false),
                    Color = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    Attempts = table.Column<int>(type: "integer", nullable: false),
                    Result = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Notes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientUpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    SyncVersion = table.Column<long>(type: "bigint", nullable: false),
                    DeletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Climbs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Climbs_ClimbingSessions_SessionId",
                        column: x => x.SessionId,
                        principalTable: "ClimbingSessions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Climbs_Problems_ProblemId",
                        column: x => x.ProblemId,
                        principalTable: "Problems",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Climbs_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkoutSets",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    WorkoutId = table.Column<Guid>(type: "uuid", nullable: false),
                    ExerciseId = table.Column<Guid>(type: "uuid", nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    Reps = table.Column<int>(type: "integer", nullable: true),
                    WeightKg = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: true),
                    DurationSeconds = table.Column<int>(type: "integer", nullable: true),
                    Rpe = table.Column<decimal>(type: "numeric(3,1)", precision: 3, scale: 1, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientUpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    SyncVersion = table.Column<long>(type: "bigint", nullable: false),
                    DeletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkoutSets", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WorkoutSets_Exercises_ExerciseId",
                        column: x => x.ExerciseId,
                        principalTable: "Exercises",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WorkoutSets_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_WorkoutSets_Workouts_WorkoutId",
                        column: x => x.WorkoutId,
                        principalTable: "Workouts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "Exercises",
                columns: new[] { "Id", "Category", "Name", "TrackingType" },
                values: new object[,]
                {
                    { new Guid("0198a000-0000-7000-8000-000000001001"), "Pull", "Pull-up", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001002"), "Pull", "Chin-up", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001003"), "Pull", "Barbell row", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001004"), "Pull", "Dumbbell row", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001005"), "Pull", "Lat pulldown", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001006"), "Pull", "Lock-off hold", "WeightAndDuration" },
                    { new Guid("0198a000-0000-7000-8000-000000001007"), "Push", "Push-up", "Reps" },
                    { new Guid("0198a000-0000-7000-8000-000000001008"), "Push", "Bench press", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001009"), "Push", "Overhead press", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001010"), "Push", "Dip", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001011"), "Legs", "Squat", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001012"), "Legs", "Deadlift", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001013"), "Legs", "Lunge", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001014"), "Legs", "Pistol squat", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001015"), "Legs", "Calf raise", "WeightAndReps" },
                    { new Guid("0198a000-0000-7000-8000-000000001016"), "Core", "Plank", "Duration" },
                    { new Guid("0198a000-0000-7000-8000-000000001017"), "Core", "Hanging leg raise", "Reps" },
                    { new Guid("0198a000-0000-7000-8000-000000001018"), "Core", "Front lever hold", "Duration" },
                    { new Guid("0198a000-0000-7000-8000-000000001019"), "Core", "Ab wheel rollout", "Reps" },
                    { new Guid("0198a000-0000-7000-8000-000000001020"), "Fingers", "Hangboard, half crimp", "WeightAndDuration" },
                    { new Guid("0198a000-0000-7000-8000-000000001021"), "Fingers", "Hangboard, open hand", "WeightAndDuration" },
                    { new Guid("0198a000-0000-7000-8000-000000001022"), "Fingers", "Campus board ladder", "Reps" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClimbingSessions_GymId",
                table: "ClimbingSessions",
                column: "GymId");

            migrationBuilder.CreateIndex(
                name: "IX_ClimbingSessions_UserId_LocalDate",
                table: "ClimbingSessions",
                columns: new[] { "UserId", "LocalDate" });

            migrationBuilder.CreateIndex(
                name: "IX_ClimbingSessions_UserId_SyncVersion",
                table: "ClimbingSessions",
                columns: new[] { "UserId", "SyncVersion" });

            migrationBuilder.CreateIndex(
                name: "IX_Climbs_ProblemId",
                table: "Climbs",
                column: "ProblemId");

            migrationBuilder.CreateIndex(
                name: "IX_Climbs_SessionId",
                table: "Climbs",
                column: "SessionId");

            migrationBuilder.CreateIndex(
                name: "IX_Climbs_UserId_SyncVersion",
                table: "Climbs",
                columns: new[] { "UserId", "SyncVersion" });

            migrationBuilder.CreateIndex(
                name: "IX_Exercises_Name",
                table: "Exercises",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Workouts_UserId_LocalDate",
                table: "Workouts",
                columns: new[] { "UserId", "LocalDate" });

            migrationBuilder.CreateIndex(
                name: "IX_Workouts_UserId_SyncVersion",
                table: "Workouts",
                columns: new[] { "UserId", "SyncVersion" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkoutSets_ExerciseId",
                table: "WorkoutSets",
                column: "ExerciseId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkoutSets_UserId_SyncVersion",
                table: "WorkoutSets",
                columns: new[] { "UserId", "SyncVersion" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkoutSets_WorkoutId",
                table: "WorkoutSets",
                column: "WorkoutId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Climbs");

            migrationBuilder.DropTable(
                name: "UserSyncStates");

            migrationBuilder.DropTable(
                name: "WorkoutSets");

            migrationBuilder.DropTable(
                name: "ClimbingSessions");

            migrationBuilder.DropTable(
                name: "Exercises");

            migrationBuilder.DropTable(
                name: "Workouts");
        }
    }
}
