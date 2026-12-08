namespace SirGRAMS.Domain.Entities;

public class AlertNotification
{
    public Guid Id { get; private set; }
    public string ExternalKey { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Message { get; private set; } = string.Empty;
    public string HazardType { get; private set; } = "General";
    public string Severity { get; private set; } = "ADVISORY";
    public string Region { get; private set; } = "PHILIPPINES";
    public bool IsNdrrmcAlert { get; private set; }
    public bool IsRead { get; private set; }
    public DateTimeOffset? AcknowledgedAt { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    private AlertNotification() { }

    public static AlertNotification Create(
        string externalKey,
        string title,
        string message,
        string hazardType,
        string severity,
        string region,
        bool isNdrrmcAlert,
        DateTimeOffset? createdAt = null)
    {
        return new AlertNotification
        {
            Id = Guid.NewGuid(),
            ExternalKey = externalKey.Trim(),
            Title = title.Trim(),
            Message = message.Trim(),
            HazardType = hazardType.Trim(),
            Severity = severity.Trim().ToUpperInvariant(),
            Region = string.IsNullOrWhiteSpace(region) ? "PHILIPPINES" : region.Trim(),
            IsNdrrmcAlert = isNdrrmcAlert,
            IsRead = false,
            AcknowledgedAt = null,
            CreatedAt = createdAt ?? DateTimeOffset.UtcNow
        };
    }

    public void MarkAsRead()
    {
        if (IsRead) return;
        IsRead = true;
        AcknowledgedAt = DateTimeOffset.UtcNow;
    }
}
