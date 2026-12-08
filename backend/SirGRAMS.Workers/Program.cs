using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa;
using SirGRAMS.Infrastructure.ExternalServices.Phivolcs;
using SirGRAMS.Workers;
using SirGRAMS.Workers.Earthquake;
using SirGRAMS.Workers.Flood;
using SirGRAMS.Workers.Typhoon;
using SirGRAMS.Workers.Volcano;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddInfrastructure(
    builder.Configuration);

var useFakePhivolcs =
    builder.Configuration.GetValue<bool>(
        "UseFakePhivolcs");

Console.WriteLine(
    $"UseFakePhivolcs = {useFakePhivolcs}");

if (useFakePhivolcs)
{
    builder.Services.AddSingleton<
        IPhivolcsEarthquakeClient,
        FakePhivolcsEarthquakeClient>();

    builder.Services.AddSingleton<
        IPhivolcsVolcanoClient,
        FakePhivolcsVolcanoClient>();
}
else
{
    builder.Services.AddHttpClient<
        IPhivolcsEarthquakeClient,
        PhivolcsEarthquakeClient>(client =>
        {
            client.BaseAddress = new Uri(
                "https://earthquake.phivolcs.dost.gov.ph/");
        })
        .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
        {
            AutomaticDecompression = System.Net.DecompressionMethods.All
        });

    builder.Services.AddHttpClient<
        IPhivolcsVolcanoClient,
        PhivolcsVolcanoClient>(client =>
    {
        client.BaseAddress = new Uri(
            "https://wovodat.phivolcs.dost.gov.ph/");
    })
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
    {
        AutomaticDecompression = System.Net.DecompressionMethods.All
    });
}

if (builder.Configuration.GetValue<bool>("UseFakePagasa"))
{
    builder.Services.AddSingleton<IPagasaTyphoonClient, FakePagasaTyphoonClient>();
}
else
{
    builder.Services.AddHttpClient<IPagasaTyphoonClient, PagasaTyphoonClient>(client =>
    {
        client.BaseAddress = new Uri("https://www.pagasa.dost.gov.ph/");
        client.Timeout = TimeSpan.FromSeconds(30);
        client.DefaultRequestHeaders.UserAgent.ParseAdd("SirGRAMS/1.0");
        client.DefaultRequestHeaders.Accept.ParseAdd("text/html");
    });
}

builder.Services.AddHostedService<Worker>();
builder.Services.AddHostedService<EarthquakePollingWorker>();
builder.Services.AddHostedService<VolcanoPollingWorker>();
builder.Services.AddHostedService<TyphoonPollingWorker>();
builder.Services.AddHostedService<FloodPollingWorker>();

var host = builder.Build();

await host.RunAsync();
