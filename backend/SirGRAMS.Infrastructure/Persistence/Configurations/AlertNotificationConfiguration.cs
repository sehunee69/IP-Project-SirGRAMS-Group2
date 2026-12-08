using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Infrastructure.Persistence.Configurations;

public sealed class AlertNotificationConfiguration : IEntityTypeConfiguration<AlertNotification>
{
    public void Configure(EntityTypeBuilder<AlertNotification> builder)
    {
        builder.ToTable("AlertNotifications");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.ExternalKey).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(240);
        builder.Property(x => x.Message).IsRequired().HasMaxLength(2000);
        builder.Property(x => x.HazardType).IsRequired().HasMaxLength(64);
        builder.Property(x => x.Severity).IsRequired().HasMaxLength(32);
        builder.Property(x => x.Region).IsRequired().HasMaxLength(200);

        builder.HasIndex(x => x.ExternalKey).IsUnique();
        builder.HasIndex(x => new { x.IsRead, x.CreatedAt });
        builder.HasIndex(x => x.Severity);
    }
}
