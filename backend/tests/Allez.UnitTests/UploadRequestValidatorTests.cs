using Allez.Application.Media;

namespace Allez.UnitTests;

public class UploadRequestValidatorTests
{
    [Theory]
    [InlineData("image/jpeg", 10 * 1024 * 1024, true)]
    [InlineData("image/jpeg", 10 * 1024 * 1024 + 1, false)]
    [InlineData("video/mp4", 100 * 1024 * 1024, true)]
    [InlineData("video/mp4", 0, false)]
    [InlineData("text/html", 100, false)]
    [InlineData("image/svg+xml", 100, false)]
    [InlineData(null, 100, false)]
    public void Type_and_size(string? type, long size, bool valid) =>
        Assert.Equal(valid, new UploadRequestValidator()
            .Validate(new UploadRequest(Guid.NewGuid(), type!, size, true)).IsValid);
}
