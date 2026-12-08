using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Infrastructure.Persistence.Configurations;

public sealed class FloodRiskConfiguration : IEntityTypeConfiguration<FloodRisk>
{
    public void Configure(EntityTypeBuilder<FloodRisk> builder)
    {
        builder.ToTable("FloodRisks");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.BasinCode).IsRequired().HasMaxLength(120);
        builder.Property(x => x.BasinName).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Status).IsRequired().HasMaxLength(120);
        builder.Property(x => x.RiskLevel).IsRequired().HasMaxLength(32);
        builder.Property(x => x.RainfallAdvisoryLevel).IsRequired().HasMaxLength(32);
        builder.Property(x => x.SourceUrl).HasMaxLength(500);

        builder.HasIndex(x => x.BasinCode).IsUnique();
        builder.HasIndex(x => x.RiskLevel);
    }
}
