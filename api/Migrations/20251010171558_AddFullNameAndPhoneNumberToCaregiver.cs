using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CareConnect_MVP.Migrations
{
    /// <inheritdoc />
    public partial class AddFullNameAndPhoneNumberToCaregiver : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "UserId",
                table: "DashboardItems",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "FullName",
                table: "Caregivers",
                type: "TEXT",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "PhoneNumber",
                table: "Caregivers",
                type: "TEXT",
                maxLength: 20,
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "UserId",
                table: "DashboardItems");

            migrationBuilder.DropColumn(
                name: "FullName",
                table: "Caregivers");

            migrationBuilder.DropColumn(
                name: "PhoneNumber",
                table: "Caregivers");
        }
    }
}
