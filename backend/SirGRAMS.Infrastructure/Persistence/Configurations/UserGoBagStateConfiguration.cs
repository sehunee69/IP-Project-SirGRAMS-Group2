using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Infrastructure.Persistence.Configurations;

public sealed class UserGoBagStateConfiguration : IEntityTypeConfiguration<UserGoBagState>
{
    public void Configure(EntityTypeBuilder<UserGoBagState> builder)
    {
        builder.ToTable("UserGoBagStates");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.CheckedItemIdsJson).IsRequired().HasMaxLength(4000);
        builder.HasIndex(x => x.UserId).IsUnique();

        builder.HasOne(x => x.User)
            .WithOne()
            .HasForeignKey<UserGoBagState>(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
