using Allez.Application.Auth;
using Allez.Application.Common;
using Allez.Domain.Auth;
using Moq;

namespace Allez.UnitTests;

public class AuthServiceTests
{
    private static readonly UserInfo Climber = new(Guid.NewGuid(), "alex@example.com", "Alex", [Roles.User]);
    private static readonly AccessToken Access = new("access", DateTimeOffset.MaxValue);
    private static readonly IssuedRefreshToken Refresh = new(Climber.Id, "refresh", DateTimeOffset.MaxValue);

    private readonly Mock<IIdentityService> _identity = new(MockBehavior.Strict);
    private readonly Mock<IAccessTokenGenerator> _accessTokens = new(MockBehavior.Strict);
    private readonly Mock<IRefreshTokenService> _refreshTokens = new(MockBehavior.Strict);

    private AuthService Service => new(_identity.Object, _accessTokens.Object, _refreshTokens.Object);

    [Fact]
    public async Task Register_trims_input_and_always_assigns_the_User_role()
    {
        _identity.Setup(i => i.CreateAsync("alex@example.com", " pass phrase ", "Alex", Roles.User, default))
            .ReturnsAsync(Climber);
        _accessTokens.Setup(a => a.Generate(Climber)).Returns(Access);
        _refreshTokens.Setup(r => r.IssueAsync(Climber.Id, default)).ReturnsAsync(Refresh);

        var result = await Service.RegisterAsync(new(" alex@example.com ", " pass phrase ", " Alex "), default);

        Assert.Equal(new AuthResult(Access, Refresh, Climber), result);
    }

    [Fact]
    public async Task Login_with_bad_credentials_issues_no_tokens()
    {
        _identity.Setup(i => i.ValidateCredentialsAsync("alex@example.com", "wrong")).ReturnsAsync((UserInfo?)null);

        await Assert.ThrowsAsync<UnauthorizedException>(
            () => Service.LoginAsync(new("alex@example.com", "wrong"), default));

        _refreshTokens.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task Refresh_uses_the_users_current_roles()
    {
        var promoted = Climber with { Roles = [Roles.User, Roles.Admin] };
        _refreshTokens.Setup(r => r.RotateAsync("old", default)).ReturnsAsync(Refresh);
        _identity.Setup(i => i.FindAsync(Climber.Id)).ReturnsAsync(promoted);
        _accessTokens.Setup(a => a.Generate(promoted)).Returns(Access);

        var result = await Service.RefreshAsync("old", default);

        Assert.Same(promoted, result.User);
    }
}
