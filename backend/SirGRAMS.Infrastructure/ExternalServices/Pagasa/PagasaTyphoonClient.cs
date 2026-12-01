using System.Globalization;
using System.Text.RegularExpressions;
using HtmlAgilityPack;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa.Models;

namespace SirGRAMS.Infrastructure.ExternalServices.Pagasa;

public sealed class PagasaTyphoonClient(HttpClient httpClient) : IPagasaTyphoonClient
{
    private const string Number = @"[0-9]+(?:\.[0-9]+)?";
    private const string ClockTime = @"[0-9]{1,2}:[0-9]{2}\s+[AP]M";
    private const RegexOptions BulletinOptions = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;

    public async Task<IReadOnlyList<PagasaTyphoonResponse>> GetActiveTyphoonsAsync(
        CancellationToken cancellationToken)
    {
        var html = await httpClient.GetStringAsync(
            "tropical-cyclone/severe-weather-bulletin", cancellationToken);

        var document = new HtmlDocument();
        document.LoadHtml(html);
        var bulletin = document.DocumentNode.SelectSingleNode(
            "//*[contains(concat(' ', normalize-space(@class), ' '), ' article-content ') and ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' tropical-cyclone-weather-bulletin-page ')]]")
            ?? document.DocumentNode.SelectSingleNode("//body")
            ?? document.DocumentNode;

        var textNodes = bulletin.SelectNodes(".//text()[not(ancestor::script or ancestor::style)]");
        var text = Regex.Replace(HtmlEntity.DeEntitize(string.Join(" ",
            textNodes?.Select(node => node.InnerText) ?? [])), @"\s+", " ");

        if (Regex.IsMatch(text, @"\bNo\s+Active\s+Tropical\s+Cyclone\b", BulletinOptions))
            return [];

        var name = Regex.Match(text,
            @"\b(?:Super Typhoon|Typhoon|Severe Tropical Storm|Tropical Storm|Tropical Depression)\s+(?<name>[A-Z][A-Z0-9-]*)",
            BulletinOptions);
        var coordinates = Regex.Match(text,
            $@"\(\s*(?<latitude>{Number})\s*°?\s*N\s*,\s*(?<longitude>{Number})\s*°?\s*E\s*\)",
            BulletinOptions);
        var movement = Regex.Match(text,
            $@"\b(?:Moving|Present Movement)\s+(?<direction>[A-Z\s-]+?)\s+at\s+(?<speed>{Number})\s*km/h",
            BulletinOptions);
        var wind = Regex.Match(text,
            $@"Maximum\s+sustained\s+winds\s+of\s+(?<wind>{Number})\s*km/h.*?gustiness\s+of\s+up\s+to\s+(?<gust>{Number})\s*km/h",
            BulletinOptions | RegexOptions.Singleline);

        if (!name.Success || !coordinates.Success || !movement.Success || !wind.Success)
            throw new InvalidDataException("PAGASA returned a bulletin without the expected tropical cyclone fields.");

        var stormName = name.Groups["name"].Value.ToUpperInvariant();
        var centerTime = ReadCenterTime(text);
        return [new PagasaTyphoonResponse(
            ExternalId: stormName,
            Name: stormName,
            Latitude: ReadNumber(coordinates, "latitude"),
            Longitude: ReadNumber(coordinates, "longitude"),
            MaximumSustainedWindKph: ReadNumber(wind, "wind"),
            GustinessKph: ReadNumber(wind, "gust"),
            MovementSpeedKph: ReadNumber(movement, "speed"),
            MovementDirection: movement.Groups["direction"].Value.Trim(),
            ObservedAt: centerTime ?? DateTimeOffset.UtcNow,
            IsPollTimestamp: centerTime is null)];
    }

    private static DateTimeOffset? ReadCenterTime(string bulletin)
    {
        var issue = Regex.Match(bulletin,
            $@"\bIssued at (?<time>{ClockTime})\s*,\s*(?<date>[0-9]+ [A-Z]+ [0-9]{{4}})",
            BulletinOptions);
        var center = Regex.Match(bulletin,
            $@"\bLocation of Center\s*\(\s*(?<time>{ClockTime})\s*\)", BulletinOptions);

        var invariant = CultureInfo.InvariantCulture;
        if (!DateOnly.TryParseExact(issue.Groups["date"].Value, "d MMMM yyyy", invariant,
                DateTimeStyles.None, out var day) ||
            day.Year < 1900 ||
            !TimeOnly.TryParseExact(issue.Groups["time"].Value, "h:mm tt", invariant,
                DateTimeStyles.None, out var issueTime) ||
            !TimeOnly.TryParseExact(center.Groups["time"].Value, "h:mm tt", invariant,
                DateTimeStyles.None, out var centerTime))
            return null;

        // An early-morning issue may report a center position observed before midnight.
        var centerDate = centerTime > issueTime ? day.AddDays(-1) : day;
        return new DateTimeOffset(centerDate.ToDateTime(centerTime), TimeSpan.FromHours(8))
            .ToUniversalTime();
    }

    private static double ReadNumber(Match match, string group)
        => double.Parse(match.Groups[group].Value, CultureInfo.InvariantCulture);
}
