using Microsoft.AspNetCore.Identity;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.API.Auth;

public sealed class UserPasswordHasherService(IPasswordHasher<AppUser> passwordHasher) : IUserPasswordHasher
{
    public string HashPassword(AppUser user, string password) =>
        passwordHasher.HashPassword(user, password);

    public bool VerifyPassword(AppUser user, string hashedPassword, string providedPassword) =>
        passwordHasher.VerifyHashedPassword(user, hashedPassword, providedPassword)
            != PasswordVerificationResult.Failed;
}
