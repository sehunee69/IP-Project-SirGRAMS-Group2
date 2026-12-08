using System.Text.RegularExpressions;
using HtmlAgilityPack;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa.Models;

namespace SirGRAMS.Infrastructure.ExternalServices.Pagasa;

public sealed class PagasaFloodClient(HttpClient httpClient) : IPagasaFloodClient
{
    private const string FloodBaseUrl = "https://bagong.pagasa.dost.gov.ph";

    public async Task<IReadOnlyList<PagasaFloodBasinResponse>> GetFloodBasinsAsync(
        CancellationToken cancellationToken = default)
    {
        var html = await httpClient.GetStringAsync("flood", cancellationToken);

        var document = new HtmlDocument();
        document.LoadHtml(html);

        var rows = document.DocumentNode.SelectNodes(
            "//div[contains(@class, 'basin-hydro-forecast')]//table//tbody//tr");

        if (rows is null || rows.Count == 0)
            return [];

        var now = DateTimeOffset.UtcNow;
        var results = new List<PagasaFloodBasinResponse>();

        foreach (var row in rows)
        {
            var cells = row.SelectNodes("./td");
            if (cells is null || cells.Count < 2) continue;

            var basinName = CleanText(cells[0].InnerText);
            if (string.IsNullOrWhiteSpace(basinName)) continue;

            var linkNode = cells[1].SelectSingleNode(".//a");
            var rawStatus = CleanText(linkNode?.InnerText ?? cells[1].InnerText);
            if (string.IsNullOrWhiteSpace(rawStatus))
            {
                rawStatus = "Non-Flood Watch";
            }

            var href = linkNode?.GetAttributeValue("href", string.Empty)?.Trim();
            string? sourceUrl = null;
            if (!string.IsNullOrWhiteSpace(href))
            {
                sourceUrl = href.StartsWith("http", StringComparison.OrdinalIgnoreCase)
                    ? href
                    : $"{FloodBaseUrl}{(href.StartsWith('/') ? href : $"/{href}")}";
            }

            var cssClass = linkNode?.GetAttributeValue("class", string.Empty) ?? string.Empty;
            var (riskLevel, rainfallAdvisoryLevel) = ClassifyStatus(rawStatus, cssClass);

            results.Add(new PagasaFloodBasinResponse(
                BasinCode: Slugify(basinName),
                BasinName: basinName,
                Status: rawStatus,
                RiskLevel: riskLevel,
                RainfallAdvisoryLevel: rainfallAdvisoryLevel,
                RainfallMmPerHr: null,
                SourceUrl: sourceUrl,
                ObservedAt: now));
        }

        return results;
    }

    private static (string RiskLevel, string RainfallAdvisory) ClassifyStatus(string status, string cssClass)
    {
        var combined = $"{status} {cssClass}".ToLowerInvariant();

        if (combined.Contains("non-flood") || combined.Contains("normal") || combined.Contains("no flood"))
            return ("LOW", "NONE");

        if (combined.Contains("critical") || combined.Contains("red") || combined.Contains("severe") || combined.Contains("evacuat"))
            return ("CRITICAL", "RED");

        if (combined.Contains("warning") || combined.Contains("orange") || combined.Contains("high"))
            return ("HIGH", "ORANGE");

        if (combined.Contains("advisory") || combined.Contains("watch") || combined.Contains("yellow") || combined.Contains("alert"))
            return ("MODERATE", "YELLOW");

        return ("LOW", "NONE");
    }

    private static string CleanText(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return string.Empty;
        return Regex.Replace(HtmlEntity.DeEntitize(input), @"\s+", " ").Trim();
    }

    private static string Slugify(string name)
    {
        var slug = Regex.Replace(name.ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? "basin" : slug;
    }
}
