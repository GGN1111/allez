using Allez.Domain.Common;
using Microsoft.AspNetCore.Identity;

namespace Allez.Infrastructure.Identity;

public sealed class ApplicationUser : IdentityUser<Guid>, IAuditable
{
    public required string DisplayName { get; set; }
    public Guid? HomeGymId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
