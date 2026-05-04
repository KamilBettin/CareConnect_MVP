using CareConnect_MVP.Models;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;

namespace CareConnect_MVP.Data
{
    public static class DbInitializer
    {
        public static void Initialize(CareConnectContext context)
        {
            context.Database.EnsureCreated();

            if (context.Users.Any())
            {
                Console.WriteLine("Database already contains users. Skipping seeding.");
                return;
            }

            Console.WriteLine("Seeding initial data...");

            // Seed Users
            var admin = new User
            {
                FullName = "Admin User",
                Address = "Admin Street 1",
                Email = "admin@careconnect.no",
                Phone = "99999999",
                Role = "Admin",
                EmergencyContact = "Admin Emergency"
            };
            admin.SetPassword("AdminPass123");

            var caregiverUser = new User
            {
                FullName = "Caregiver Test",
                Address = "Caregiver Street 2",
                Email = "caregiver@careconnect.no",
                Phone = "88888888",
                Role = "Caregiver",
                EmergencyContact = "Caregiver Emergency"
            };
            caregiverUser.SetPassword("CaregiverPass123");

            var clientUser = new User
            {
                FullName = "Client User",
                Address = "Client Street 3",
                Email = "client@careconnect.no",
                Phone = "77777777",
                Role = "Client",
                EmergencyContact = "Client Emergency"
            };
            clientUser.SetPassword("ClientPass123");

            context.Users.AddRange(admin, caregiverUser, clientUser);
            context.SaveChanges();

            // Seed Caregiver
            var caregiver = new Caregiver
            {
                UserId = caregiverUser.UserId,
                
                Specialty = "Elderly Care",
                IsAvailable = true
            };

            context.Caregivers.Add(caregiver);
            context.SaveChanges();

            // Seed Availability for next 120 days, 06:00–23:00
            var availabilitySlots = new List<Availability>();
            for (int i = 0; i < 120; i++)
            {
                var date = DateTime.Today.AddDays(i);
                availabilitySlots.Add(new Availability
                {
                    CaregiverId = caregiver.CaregiverId,
                    StartTime = date.AddHours(6),
                    EndTime = date.AddHours(23),
                    Notes = "Full day availability"
                });
            }
            context.Availabilities.AddRange(availabilitySlots);
            context.SaveChanges();

            Console.WriteLine("Seeding completed.");
        }
    }
}
