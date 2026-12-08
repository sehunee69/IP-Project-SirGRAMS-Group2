using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Common.Interfaces;

public interface IJwtTokenService
{
    string CreateToken(AppUser user);
}
