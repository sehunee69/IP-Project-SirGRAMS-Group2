using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Auth.DTOs;

namespace SirGRAMS.Application.Features.Auth.Commands.LoginUser;

public sealed record LoginUserCommand(
    string Identifier,
    string Password) : IRequest<AuthOperationResult>;

public sealed class LoginUserCommandHandler(
    IAppUserRepository userRepository,
    IJwtTokenService jwtTokenService,
    IUserPasswordHasher passwordHasher)
    : IRequestHandler<LoginUserCommand, AuthOperationResult>
{
    public async Task<AuthOperationResult> Handle(
        LoginUserCommand request,
        CancellationToken cancellationToken)
    {
        var identifier = (request.Identifier ?? string.Empty).Trim().ToLowerInvariant();
        var password = request.Password ?? string.Empty;

        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrEmpty(password))
            return new AuthOperationResult(400, "Email and password are required.", null);

        var user = await userRepository.GetByEmailAsync(identifier, cancellationToken);
        if (user is null || !passwordHasher.VerifyPassword(user, user.PasswordHash, password))
            return new AuthOperationResult(401, "Invalid email or password.", null);

        var token = jwtTokenService.CreateToken(user);
        var profile = new UserProfileDto(user.Id, user.FullName, user.Email, user.Role, user.CreatedAt);
        return new AuthOperationResult(200, null, new AuthResponseDto(token, profile));
    }
}
