using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SirGRAMS.API.Auth;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Context;

namespace SirGRAMS.API.Controllers;

public sealed record RegisterRequest(string FullName, string Email, string Password);
public sealed record LoginRequest(string Identifier, string Password);
public sealed record UserProfileDto(Guid Id, string FullName, string Email, string Role, DateTimeOffset CreatedAt);
public sealed record AuthResponse(string Token, UserProfileDto User);

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    AppDbContext dbContext,
    JwtTokenService jwtTokenService,
    IPasswordHasher<AppUser> passwordHasher) : ControllerBase
{
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Register(
        [FromBody] RegisterRequest request,
        CancellationToken cancellationToken = default)
    {
        var fullName = (request.FullName ?? string.Empty).Trim();
        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var password = request.Password ?? string.Empty;

        if (fullName.Length < 2)
            return BadRequest("Full name must be at least 2 characters.");
        if (!email.Contains('@') || !email.Contains('.'))
            return BadRequest("Enter a valid email address.");
        if (password.Length < 8)
            return BadRequest("Password must be at least 8 characters.");

        var exists = await dbContext.AppUsers
            .AsNoTracking()
            .AnyAsync(u => u.Email == email, cancellationToken);
        if (exists)
            return Conflict("An account with this email already exists.");

        var user = AppUser.Create(fullName, email, passwordHash: string.Empty, role: "registered");
        var hashed = passwordHasher.HashPassword(user, password);
        user = AppUser.Create(fullName, email, passwordHash: hashed, role: "registered");

        await dbContext.AppUsers.AddAsync(user, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        var token = jwtTokenService.CreateToken(user);
        var profile = new UserProfileDto(user.Id, user.FullName, user.Email, user.Role, user.CreatedAt);
        return CreatedAtAction(nameof(Me), new AuthResponse(token, profile));
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken = default)
    {
        var identifier = (request.Identifier ?? string.Empty).Trim().ToLowerInvariant();
        var password = request.Password ?? string.Empty;

        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrEmpty(password))
            return BadRequest("Email and password are required.");

        var user = await dbContext.AppUsers
            .FirstOrDefaultAsync(u => u.Email == identifier, cancellationToken);
        if (user is null)
            return Unauthorized("Invalid email or password.");

        var verify = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password);
        if (verify == PasswordVerificationResult.Failed)
            return Unauthorized("Invalid email or password.");

        var token = jwtTokenService.CreateToken(user);
        var profile = new UserProfileDto(user.Id, user.FullName, user.Email, user.Role, user.CreatedAt);
        return Ok(new AuthResponse(token, profile));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserProfileDto>> Me(CancellationToken cancellationToken = default)
    {
        var userIdRaw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdRaw, out var userId))
            return Unauthorized();

        var user = await dbContext.AppUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
            return Unauthorized();

        return Ok(new UserProfileDto(user.Id, user.FullName, user.Email, user.Role, user.CreatedAt));
    }
}
