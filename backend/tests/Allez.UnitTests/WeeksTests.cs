using Allez.Domain.Logs;

namespace Allez.UnitTests;

public class WeeksTests
{
    // 4 January 2027 is a Monday.
    private static readonly DateOnly Monday = new(2027, 1, 4);

    [Theory]
    [InlineData(-1, -7)]
    [InlineData(0, 0)]
    [InlineData(6, 0)]
    [InlineData(7, 7)]
    public void Weeks_start_on_monday(int offset, int expectedOffset) =>
        Assert.Equal(Monday.AddDays(expectedOffset), Weeks.StartOf(Monday.AddDays(offset)));

    // Offsets are days relative to this Monday; today is the Wednesday.
    [Theory]
    [InlineData(new int[0], 0, 0)]
    [InlineData(new[] { 0 }, 1, 1)]
    [InlineData(new[] { -7, -14 }, 2, 2)]            // nothing yet this week: the streak still stands
    [InlineData(new[] { 1, -1, -8 }, 3, 3)]
    [InlineData(new[] { -14, -21, -28 }, 0, 3)]      // last week was missed
    [InlineData(new[] { 0, 1, 2 }, 1, 1)]            // several days in one week count once
    [InlineData(new[] { 0, -14, -21 }, 1, 2)]
    [InlineData(new[] { 0, 7, 14 }, 1, 1)]           // future dates do not count
    public void Streaks(int[] offsets, int current, int longest) =>
        Assert.Equal((current, longest), Weeks.Streaks(offsets.Select(Monday.AddDays), Monday.AddDays(2)));
}
