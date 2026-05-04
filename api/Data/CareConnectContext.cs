using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using CareConnect_MVP.Models;

using Microsoft.Extensions.Logging;

namespace CareConnect_MVP.Data
{
    public class CareConnectContext : DbContext
    {
        public CareConnectContext(DbContextOptions<CareConnectContext> options) : base(options) { }

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            optionsBuilder.ConfigureWarnings(warnings =>
                warnings.Ignore(CoreEventId.ManyServiceProvidersCreatedWarning));
        }
        public DbSet<User> Users { get; set; }
        public DbSet<Appointment> Appointments { get; set; }
        public DbSet<Availability> Availabilities { get; set; }
        public DbSet<Caregiver> Caregivers { get; set; }
        public DbSet<Message> Messages { get; set; }


        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Appointment → User (Client)
            modelBuilder.Entity<Appointment>()
                .HasOne(a => a.Client)
                .WithMany(u => u.ClientAppointments)
                .HasForeignKey(a => a.ClientId)
                .OnDelete(DeleteBehavior.Restrict);

            // Appointment → Caregiver
            modelBuilder.Entity<Appointment>()
                .HasOne(a => a.Caregiver)
                .WithMany(u => u.CaregiverAppointments)
                .HasForeignKey(a => a.CaregiverId)
                .OnDelete(DeleteBehavior.Restrict);

            // Availability → Caregiver
            modelBuilder.Entity<Availability>()
                .HasOne(a => a.Caregiver)
                .WithMany(c => c.AvailabilitySlots)
                .HasForeignKey(a => a.CaregiverId)
                .OnDelete(DeleteBehavior.Cascade);

            // Message → Sender
            modelBuilder.Entity<Message>()
                .HasOne(m => m.Sender)
                .WithMany()
                .HasForeignKey(m => m.SenderUserId)
                .OnDelete(DeleteBehavior.Cascade);

            // Message → Receiver
            modelBuilder.Entity<Message>()
                .HasOne(m => m.Receiver)
                .WithMany()
                .HasForeignKey(m => m.ReceiverUserId)
                .OnDelete(DeleteBehavior.Cascade);

            // Caregiver ↔ User (explicit one-to-one)
            modelBuilder.Entity<Caregiver>()
                .HasOne(c => c.User)
                .WithOne(u => u.Caregiver)
                .HasForeignKey<Caregiver>(c => c.UserId)
                .IsRequired(); // ensures EF treats it as required
        }

    }
}
