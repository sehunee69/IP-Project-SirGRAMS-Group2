using Microsoft.EntityFrameworkCore;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Context;

namespace SirGRAMS.Infrastructure.Repositories;

public sealed class FloodRiskRepository(AppDbContext dbContext) : IFloodRiskRepository
{
    private static int RiskPriority(string riskLevel) =>
        riskLevel.ToUpperInvariant() switch
        {
            "CRITICAL" => 4,
            "HIGH" => 3,
            "MODERATE" => 2,
            "LOW" => 1,
            _ => 0
        };

    public async Task<IReadOnlyList<FloodRisk>> GetAllAsync(
        string? riskLevel = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.FloodRisks.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(riskLevel))
        {
            var normalized = riskLevel.Trim().ToUpperInvariant();
            query = query.Where(x => x.RiskLevel == normalized);
        }

        var list = await query.ToListAsync(cancellationToken);
        return list
            .OrderByDescending(x => RiskPriority(x.RiskLevel))
            .ThenBy(x => x.BasinName)
            .ToList();
    }

    public Task<FloodRisk?> GetByBasinCodeAsync(
        string basinCode,
        CancellationToken cancellationToken = default)
    {
        var normalized = basinCode.Trim().ToLowerInvariant();
        return dbContext.FloodRisks
            .FirstOrDefaultAsync(x => x.BasinCode == normalized, cancellationToken);
    }

    public async Task UpsertRangeAsync(
        IEnumerable<FloodRisk> incoming,
        CancellationToken cancellationToken = default)
    {
        var incomingList = incoming.ToList();
        if (incomingList.Count == 0) return;

        var codes = incomingList.Select(x => x.BasinCode).Distinct().ToList();
        var existingByCode = await dbContext.FloodRisks
            .Where(x => codes.Contains(x.BasinCode))
            .ToDictionaryAsync(x => x.BasinCode, cancellationToken);

        foreach (var item in incomingList)
        {
            if (existingByCode.TryGetValue(item.BasinCode, out var existing))
            {
                existing.UpdateObservation(
                    item.BasinName,
                    item.Status,
                    item.RiskLevel,
                    item.RainfallAdvisoryLevel,
                    item.RainfallMmPerHr,
                    item.SourceUrl,
                    item.ObservedAt);
            }
            else
            {
                await dbContext.FloodRisks.AddAsync(item, cancellationToken);
                existingByCode[item.BasinCode] = item;
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
