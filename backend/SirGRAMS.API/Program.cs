using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using SirGRAMS.API.Auth;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Earthquakes.Queries.GetRecentEarthquakes;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddInfrastructure(
    builder.Configuration);
builder.Services.AddSignalR();
builder.Services.AddMediatR(configuration =>
{
    configuration.RegisterServicesFromAssembly(
        typeof(GetRecentEarthquakesQuery).Assembly);
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("SirGRAMS", policy =>
        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod());
});

builder.Services.AddSingleton<JwtTokenService>();
builder.Services.AddSingleton<IJwtTokenService>(sp => sp.GetRequiredService<JwtTokenService>());
builder.Services.AddScoped<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();
builder.Services.AddScoped<IUserPasswordHasher, UserPasswordHasherService>();

var jwtSigningKey = builder.Configuration["Jwt:SigningKey"] is { Length: >= 32 } configuredKey
    ? configuredKey
    : JwtTokenService.DefaultDevSigningKey;
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "SirGRAMS.API";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "SirGRAMS.Frontend";

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSigningKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(2)
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddControllers();

var app = builder.Build();

app.UseCors("SirGRAMS");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.Run();
