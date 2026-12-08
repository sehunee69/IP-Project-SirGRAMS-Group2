using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Auth.DTOs;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Features.Auth.Commands.RegisterUser;

public sealed record RegisterUserCommand(
    string FullName,
    string Email,
    string Password) : IRequest<AuthOperationResult>;

public sealed class RegisterUserCommandHandler(
    IAppUserRepository userRepository,
    IJwtTokenService jwtTokenService,
    IUserPasswordHasher passwordHasher)
    : IRequestHandler<RegisterUserCommand, AuthOperationResult>
{
    public async Task<AuthOperationResult> Handle(
        RegisterUserCommand request,
        CancellationToken cancellationToken)
    {
        var fullName = (request.FullName ?? string.Empty).Trim();
        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var password = request.Password ?? string.Empty;

        if (fullName.Length < 2)
            return new AuthOperationResult(400, "Full name must be at least 2 characters.", null);
        if (!email.Contains('@') || !email.Contains('.'))
            return new AuthOperationResult(400, "Enter a valid email address.", null);
        if (password.Length < 8)
            return new AuthOperationResult(400, "Password must be at least 8 characters.", null);

        var exists = await userRepository.ExistsByEmailAsync(email, cancellationToken);
        if (exists)
            return new AuthOperationResult(409, "An account with this email already exists.", null);

        var user = AppUser.Create(fullName, email, passwordHash: string.Empty, role: "registered");
        var hashed = passwordHasher.HashPassword(user, password);
        user = AppUser.Create(fullName, email, passwordHash: hashed, role: "registered");

        await userRepository.AddAsync(user, cancellationToken);

        var token = jwtTokenService.CreateToken(user);
        var profile = new UserProfileDto(user.Id, user.FullName, user.Email, user.Role, user.CreatedAt);
        return new AuthOperationResult(201, null, new AuthResponseDto(token, profile));
    }
}
