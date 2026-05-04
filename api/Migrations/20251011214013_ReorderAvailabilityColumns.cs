using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CareConnect_MVP.Migrations
{
    /// <inheritdoc />
    public partial class ReorderAvailabilityColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
        CREATE TABLE Availabilities_new (
            Id INTEGER PRIMARY KEY,
            CaregiverId INTEGER NOT NULL,
            StartTime DATETIME NOT NULL,
            EndTime DATETIME NOT NULL,
            Notes TEXT
        );

        INSERT INTO Availabilities_new (Id, CaregiverId, StartTime, EndTime, Notes)
        SELECT Id, CaregiverId, StartTime, EndTime, Notes FROM Availabilities;

        DROP TABLE Availabilities;

        ALTER TABLE Availabilities_new RENAME TO Availabilities;
    ");

        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
        CREATE TABLE Availabilities_old (
            Id INTEGER PRIMARY KEY,
            CaregiverId INTEGER NOT NULL,
            EndTime DATETIME NOT NULL,
            Notes TEXT,
            StartTime DATETIME NOT NULL
        );

        INSERT INTO Availabilities_old (Id, CaregiverId, EndTime, Notes, StartTime)
        SELECT Id, CaregiverId, EndTime, Notes, StartTime FROM Availabilities;

        DROP TABLE Availabilities;

        ALTER TABLE Availabilities_old RENAME TO Availabilities;
    ");
        }
    }
}
