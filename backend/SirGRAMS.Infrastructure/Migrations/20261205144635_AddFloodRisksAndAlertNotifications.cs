using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SirGRAMS.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddFloodRisksAndAlertNotifications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AlertNotifications",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ExternalKey = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Title = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    Message = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    HazardType = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Severity = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Region = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    IsNdrrmcAlert = table.Column<bool>(type: "boolean", nullable: false),
                    IsRead = table.Column<bool>(type: "boolean", nullable: false),
                    AcknowledgedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AlertNotifications", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "FloodRisks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    BasinCode = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    BasinName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Status = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    RiskLevel = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    RainfallAdvisoryLevel = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    RainfallMmPerHr = table.Column<double>(type: "double precision", nullable: true),
                    SourceUrl = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    ObservedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FloodRisks", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AlertNotifications_ExternalKey",
                table: "AlertNotifications",
                column: "ExternalKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AlertNotifications_IsRead_CreatedAt",
                table: "AlertNotifications",
                columns: new[] { "IsRead", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_AlertNotifications_Severity",
                table: "AlertNotifications",
                column: "Severity");

            migrationBuilder.CreateIndex(
                name: "IX_FloodRisks_BasinCode",
                table: "FloodRisks",
                column: "BasinCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FloodRisks_RiskLevel",
                table: "FloodRisks",
                column: "RiskLevel");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AlertNotifications");

            migrationBuilder.DropTable(
                name: "FloodRisks");
        }
    }
}
