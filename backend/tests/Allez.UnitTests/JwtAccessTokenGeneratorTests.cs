using Allez.Application.Auth;
using Allez.Domain.Auth;
using Allez.Infrastructure.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Moq;

namespace Allez.UnitTests;

public class JwtAccessTokenGeneratorTests
{
    [Fact]
    public void Token_carries_id_and_roles_but_no_personal_data()
    {
        var now = new DateTimeOffset(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);
        var clock = new Mock<TimeProvider>();
        clock.Setup(c => c.GetUtcNow()).Returns(now);
        var options = Options.Create(new JwtOptions
        {
            Issuer = "issuer", Audience = "audience", SigningKey = new string('k', 32), AccessTokenMinutes = 15,
        });
        var user = new UserInfo(Guid.NewGuid(), "alex@example.com", "Alex", [Roles.User, Roles.Admin]);

        var access = new JwtAccessTokenGenerator(options, clock.Object).Generate(user);

        var jwt = new JsonWebToken(access.Value);
        Assert.Equal(now.AddMinutes(15), access.ExpiresAt);
        Assert.Equal(access.ExpiresAt.UtcDateTime, jwt.ValidTo);
        Assert.Equal(user.Id.ToString(), jwt.Subject);
        Assert.Equal(user.Roles, jwt.Claims.Where(c => c.Type == "role").Select(c => c.Value));
        Assert.DoesNotContain(jwt.Claims, c => c.Value.Contains("alex", StringComparison.OrdinalIgnoreCase));
    }
}
