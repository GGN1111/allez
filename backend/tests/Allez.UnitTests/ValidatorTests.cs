using Allez.Application.Auth;

namespace Allez.UnitTests;

public class ValidatorTests
{
    [Theory]
    [InlineData("alex@example.com", "long enough", "Alex", null)]
    [InlineData("not-an-email", "long enough", "Alex", "Email")]
    [InlineData("alex@example.com", "too short", "Alex", "Password")]
    [InlineData("alex@example.com", "long enough", "   ", "DisplayName")]
    [InlineData(null, "long enough", "Alex", "Email")]
    public void Register_request(string? email, string password, string name, string? invalidProperty)
    {
        var result = new RegisterRequestValidator().Validate(new RegisterRequest(email!, password, name));

        Assert.Equal(invalidProperty is null ? [] : [invalidProperty],
            result.Errors.Select(e => e.PropertyName).Distinct());
    }
}
