namespace SirGRAMS.Application.Features.Auth.DTOs;

public sealed record UserProfileDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    DateTimeOffset CreatedAt);

public sealed record AuthResponseDto(string Token, UserProfileDto User);

public sealed record AuthOperationResult(
    int StatusCode,
    string? Error,
    AuthResponseDto? Data);
