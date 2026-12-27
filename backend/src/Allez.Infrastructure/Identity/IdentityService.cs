using Allez.Application.Auth;
using Allez.Application.Common;
using Allez.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Allez.Infrastructure.Identity;

public sealed class IdentityService(UserManager<ApplicationUser> users, AppDbContext db) : IIdentityService
{
    private const string EmailTaken = "An account with this email already exists.";

    public async Task<UserInfo> CreateAsync(
        string email, string password, string displayName, string role, CancellationToken ct)
    {
        var user = new ApplicationUser
        {
            Id = Guid.CreateVersion7(),
            Email = email,
            UserName = email,
            DisplayName = displayName,
        };

        // The user and their role are saved together or not at all.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            EnsureSucceeded(await users.CreateAsync(user, password));
            EnsureSucceeded(await users.AddToRoleAsync(user, role));
            await transaction.CommitAsync(ct);
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Two registrations passed Identity's check at once; the unique index stopped the second.
            throw new ConflictException(EmailTaken);
        }

        return new UserInfo(user.Id, email, displayName, [role]);
    }

    public async Task<UserInfo?> ValidateCredentialsAsync(string email, string password)
    {
        var user = await users.FindByEmailAsync(email);
        if (user is null)
        {
            // Spend the same time as a real check, so timing does not reveal which emails exist.
            users.PasswordHasher.HashPassword(null!, password);
            return null;
        }

        var passwordIsValid = await users.CheckPasswordAsync(user, password);
        if (await users.IsLockedOutAsync(user))
            return null;

        if (!passwordIsValid)
        {
            await users.AccessFailedAsync(user);
            return null;
        }

        if (user.AccessFailedCount > 0)
            await users.ResetAccessFailedCountAsync(user);
        return await ToInfoAsync(user);
    }

    public async Task<UserInfo?> FindAsync(Guid userId) =>
        await users.FindByIdAsync(userId.ToString()) is { } user ? await ToInfoAsync(user) : null;

    public async Task<UserInfo?> UpdateProfileAsync(
        Guid userId, string displayName, Guid? homeGymId, CancellationToken ct)
    {
        if (homeGymId is not null && !await db.Gyms.AnyAsync(g => g.Id == homeGymId, ct))
            throw Validation.Error(nameof(UpdateProfileRequest.HomeGymId), "This gym does not exist.");

        if (await users.FindByIdAsync(userId.ToString()) is not { } user)
            return null;

        user.DisplayName = displayName;
        user.HomeGymId = homeGymId;
        EnsureSucceeded(await users.UpdateAsync(user));
        return await ToInfoAsync(user);
    }

    public Task<int> CountUsersAsync(CancellationToken ct) => users.Users.CountAsync(ct);

    private async Task<UserInfo> ToInfoAsync(ApplicationUser user) =>
        new(user.Id, user.Email!, user.DisplayName, [.. await users.GetRolesAsync(user)], user.HomeGymId);

    private static void EnsureSucceeded(IdentityResult result)
    {
        if (result.Succeeded)
            return;

        if (result.Errors.Any(e => e.Code is
                nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName)))
            throw new ConflictException(EmailTaken);

        if (result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.ConcurrencyFailure)))
            throw new ConflictException("The account was changed by another request. Please try again.");

        // Requests are validated earlier, so anything else is a bug and should surface as a 500.
        throw new InvalidOperationException(
            "Identity operation failed: " + string.Join("; ", result.Errors.Select(e => e.Description)));
    }
}
