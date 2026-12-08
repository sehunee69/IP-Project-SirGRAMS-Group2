namespace SirGRAMS.Domain.Entities;

public class UserGoBagState
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public string CheckedItemIdsJson { get; private set; } = "[]";
    public DateTimeOffset UpdatedAt { get; private set; }

    public AppUser User { get; private set; } = null!;

    private UserGoBagState() { }

    public static UserGoBagState Create(Guid userId, string checkedItemIdsJson)
    {
        return new UserGoBagState
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            CheckedItemIdsJson = string.IsNullOrWhiteSpace(checkedItemIdsJson) ? "[]" : checkedItemIdsJson,
            UpdatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateItems(string checkedItemIdsJson)
    {
        CheckedItemIdsJson = string.IsNullOrWhiteSpace(checkedItemIdsJson) ? "[]" : checkedItemIdsJson;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
