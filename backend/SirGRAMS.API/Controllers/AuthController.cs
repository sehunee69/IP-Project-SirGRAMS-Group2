using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SirGRAMS.Application.Features.Auth.Commands.LoginUser;
using SirGRAMS.Application.Features.Auth.Commands.RegisterUser;
using SirGRAMS.Application.Features.Auth.DTOs;
using SirGRAMS.Application.Features.Auth.Queries.GetCurrentUser;

namespace SirGRAMS.API.Controllers;

public sealed record RegisterRequest(string FullName, string Email, string Password);
public sealed record LoginRequest(string Identifier, string Password);

[ApiController]
[Route("api/auth")]
public sealed class AuthController(ISender mediator) : ControllerBase
{
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponseDto>> Register(
        [FromBody] RegisterRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(
            new RegisterUserCommand(request.FullName, request.Email, request.Password),
            cancellationToken);

        return result.StatusCode switch
        {
            201 => CreatedAtAction(nameof(Me), result.Data),
            409 => Conflict(result.Error),
            _ => BadRequest(result.Error)
        };
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponseDto>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(
            new LoginUserCommand(request.Identifier, request.Password),
            cancellationToken);

        return result.StatusCode switch
        {
            200 => Ok(result.Data),
            401 => Unauthorized(result.Error),
            _ => BadRequest(result.Error)
        };
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserProfileDto>> Me(CancellationToken cancellationToken = default)
    {
        var userIdRaw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdRaw, out var userId))
            return Unauthorized();

        var profile = await mediator.Send(new GetCurrentUserQuery(userId), cancellationToken);
        return profile is null ? Unauthorized() : Ok(profile);
    }
}
