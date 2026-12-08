using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Auth.DTOs;

namespace SirGRAMS.Application.Features.Auth.Queries.GetCurrentUser;

public sealed record GetCurrentUserQuery(Guid UserId) : IRequest<UserProfileDto?>;

public sealed class GetCurrentUserQueryHandler(IAppUserRepository userRepository)
    : IRequestHandler<GetCurrentUserQuery, UserProfileDto?>
{
    public async Task<UserProfileDto?> Handle(
        GetCurrentUserQuery request,
        CancellationToken cancellationToken)
    {
        var user = await userRepository.GetByIdAsync(request.UserId, cancellationToken);
        return user is null
            ? null
            : new UserProfileDto(user.Id, user.FullName, user.Email, user.Role, user.CreatedAt);
    }
}
