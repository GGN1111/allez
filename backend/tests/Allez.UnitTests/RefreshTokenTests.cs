using Allez.Domain.Auth;

namespace Allez.UnitTests;

public class RefreshTokenTests
{
    private static readonly DateTimeOffset Now = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    private static RefreshToken NewToken() => RefreshToken.StartFamily(Guid.NewGuid(), "old", Now.AddDays(30));

    [Fact]
    public void Rotate_spends_the_token_and_continues_the_family()
    {
        var token = NewToken();

        var next = token.Rotate("new", Now, Now.AddDays(31));

        Assert.False(token.IsActive(Now));
        Assert.True(next.IsActive(Now));
        Assert.Equal((token.UserId, token.FamilyId, "new"), (next.UserId, next.FamilyId, next.TokenHash));
    }

    [Fact]
    public void A_spent_token_cannot_be_rotated_again()
    {
        var token = NewToken();
        token.Rotate("new", Now, Now.AddDays(31));

        Assert.Throws<InvalidOperationException>(() => token.Rotate("newer", Now, Now.AddDays(31)));
    }

    [Fact]
    public void A_token_expires_at_its_expiry_time()
    {
        var token = NewToken();

        Assert.True(token.IsActive(token.ExpiresAt.AddTicks(-1)));
        Assert.False(token.IsActive(token.ExpiresAt));
    }

    [Theory]
    [InlineData(10, false)]
    [InlineData(11, true)]
    public void Reuse_is_suspicious_only_after_the_leeway(int secondsLater, bool expected)
    {
        var token = NewToken();
        token.Rotate("new", Now, Now.AddDays(31));

        Assert.Equal(expected, token.IsSuspiciousReuse(Now.AddSeconds(secondsLater)));
    }

    [Fact]
    public void An_unused_token_is_never_suspicious() => Assert.False(NewToken().IsSuspiciousReuse(Now.AddDays(60)));
}
