using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Common.Interfaces;

public interface IUserPasswordHasher
{
    string HashPassword(AppUser user, string password);
    bool VerifyPassword(AppUser user, string hashedPassword, string providedPassword);
}
