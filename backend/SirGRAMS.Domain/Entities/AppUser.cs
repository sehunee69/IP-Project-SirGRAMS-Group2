namespace SirGRAMS.Domain.Entities;

public class AppUser
{
    public Guid Id { get; private set; }
    public string FullName { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string Role { get; private set; } = "registered";
    public DateTimeOffset CreatedAt { get; private set; }

    private AppUser() { }

    public static AppUser Create(string fullName, string email, string passwordHash, string role = "registered")
    {
        return new AppUser
        {
            Id = Guid.NewGuid(),
            FullName = fullName.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            Role = string.IsNullOrWhiteSpace(role) ? "registered" : role.Trim().ToLowerInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }
}
