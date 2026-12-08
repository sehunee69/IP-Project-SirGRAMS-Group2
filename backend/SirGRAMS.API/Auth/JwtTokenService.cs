using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.API.Auth;

public sealed class JwtTokenService(IConfiguration configuration) : IJwtTokenService
{
    public const string DefaultDevSigningKey = "SirGRAMS-Dev-Only-JWT-Signing-Key-Change-In-Production-2026!";

    public string SigningKey =>
        configuration["Jwt:SigningKey"] is { Length: >= 32 } key
            ? key
            : DefaultDevSigningKey;

    public string Issuer => configuration["Jwt:Issuer"] ?? "SirGRAMS.API";
    public string Audience => configuration["Jwt:Audience"] ?? "SirGRAMS.Frontend";

    public string CreateToken(AppUser user)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.Role),
            new("role", user.Role)
        };

        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(SigningKey));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: Issuer,
            audience: Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
