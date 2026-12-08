namespace SirGRAMS.Domain.Entities;

public class FloodRisk
{
    public Guid Id { get; private set; }
    public string BasinCode { get; private set; } = string.Empty;
    public string BasinName { get; private set; } = string.Empty;
    public string Status { get; private set; } = string.Empty;
    public string RiskLevel { get; private set; } = "LOW";
    public string RainfallAdvisoryLevel { get; private set; } = "NONE";
    public double? RainfallMmPerHr { get; private set; }
    public string? SourceUrl { get; private set; }
    public DateTimeOffset ObservedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }

    private FloodRisk() { }

    public static FloodRisk Create(
        string basinCode,
        string basinName,
        string status,
        string riskLevel,
        string rainfallAdvisoryLevel,
        double? rainfallMmPerHr,
        string? sourceUrl,
        DateTimeOffset observedAt)
    {
        return new FloodRisk
        {
            Id = Guid.NewGuid(),
            BasinCode = basinCode.Trim().ToLowerInvariant(),
            BasinName = basinName.Trim(),
            Status = status.Trim(),
            RiskLevel = riskLevel.Trim().ToUpperInvariant(),
            RainfallAdvisoryLevel = rainfallAdvisoryLevel.Trim().ToUpperInvariant(),
            RainfallMmPerHr = rainfallMmPerHr,
            SourceUrl = sourceUrl,
            ObservedAt = observedAt,
            UpdatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateObservation(
        string basinName,
        string status,
        string riskLevel,
        string rainfallAdvisoryLevel,
        double? rainfallMmPerHr,
        string? sourceUrl,
        DateTimeOffset observedAt)
    {
        BasinName = basinName.Trim();
        Status = status.Trim();
        RiskLevel = riskLevel.Trim().ToUpperInvariant();
        RainfallAdvisoryLevel = rainfallAdvisoryLevel.Trim().ToUpperInvariant();
        RainfallMmPerHr = rainfallMmPerHr;
        SourceUrl = sourceUrl;
        ObservedAt = observedAt;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
