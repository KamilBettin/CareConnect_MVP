using System.Security.Claims;
using CareConnect_MVP.Controllers;
using CareConnect_MVP.DAL;
using CareConnect_MVP.Data;
using CareConnect_MVP.DTOs;
using CareConnect_MVP.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;


namespace CareConnect_MVP.Tests
{
    public class AppointmentRepositoryTests
    {
        private static CareConnectContext NewContext(string dbName)
        {
            var options = new DbContextOptionsBuilder<CareConnectContext>()
                .UseInMemoryDatabase(databaseName: dbName)
                .Options;

            return new CareConnectContext(options);
        }

        private static ControllerContext WithUser(int userId)
        {
            var user = new ClaimsPrincipal(new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
                new Claim(ClaimTypes.Role, "Client")
            }, "TestAuth"));

            return new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = user }
            };
        }

        // CREATE — Positive
        [Fact]
        public async Task Create_ReturnsOk_OnValidRequest()
        {
            var ctx = NewContext(nameof(Create_ReturnsOk_OnValidRequest));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            // Seed client user and caregiver with linked user
            var client = new User { UserId = 10, FullName = "Client", Address = "A" };
            var caregiverUser = new User { UserId = 20, FullName = "Care", Role = "Caregiver" };
            var caregiver = new Caregiver { CaregiverId = 5, UserId = caregiverUser.UserId };
            ctx.Users.AddRange(client, caregiverUser);
            ctx.Caregivers.Add(caregiver);
            await ctx.SaveChangesAsync();

            userRepo.Setup(r => r.GetByIdAsync(10)).ReturnsAsync(client);
            availRepo.Setup(r => r.IsAvailableAsync(5, It.IsAny<DateTime>(), It.IsAny<DateTime>())).ReturnsAsync(true);
            apptRepo.Setup(r => r.AddAsync(It.IsAny<Appointment>())).Returns(Task.CompletedTask);

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(10)
            };

            var model = new AppointmentCreateRequestDto
            {
                CaregiverId = 5,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping",
                UseDefaultLocation = true
            };

            var result = await controller.CreateAppointment(model, null);
            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(StatusCodes.Status200OK, ok.StatusCode);
        }

        // CREATE — Negative: invalid model state
        [Fact]
        public async Task Create_Returns400_WhenModelStateInvalid()
        {
            var ctx = NewContext(nameof(Create_Returns400_WhenModelStateInvalid));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(1)
            };

            controller.ModelState.AddModelError("CaregiverId", "Required");

            var model = new AppointmentCreateRequestDto
            {
                CaregiverId = 0,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping",
                UseDefaultLocation = true
            };

            var result = await controller.CreateAppointment(model, null);
            var bad = Assert.IsType<BadRequestObjectResult>(result);
            Assert.Equal(StatusCodes.Status400BadRequest, bad.StatusCode);
            Assert.IsType<ValidationProblemDetails>(bad.Value);
        }

        // CREATE — Negative: caregiver unavailable (already have similar test, but keep for CRUD pack)
        [Fact]
        public async Task Create_Returns400_WhenCaregiverUnavailable()
        {
            var ctx = NewContext(nameof(Create_Returns400_WhenCaregiverUnavailable));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var client = new User { UserId = 2, FullName = "Client 2", Address = "A" };
            ctx.Users.Add(client);
            await ctx.SaveChangesAsync();
            userRepo.Setup(r => r.GetByIdAsync(2)).ReturnsAsync(client);

            availRepo.Setup(r => r.IsAvailableAsync(It.IsAny<int>(), It.IsAny<DateTime>(), It.IsAny<DateTime>()))
                    .ReturnsAsync(false);

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(2)
            };

            var model = new AppointmentCreateRequestDto
            {
                CaregiverId = 9,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping",
                UseDefaultLocation = true
            };

            var result = await controller.CreateAppointment(model, null);
            var bad = Assert.IsType<BadRequestObjectResult>(result);
            Assert.Equal(StatusCodes.Status400BadRequest, bad.StatusCode);
        }

        // CREATE — Negative: location required when UseDefaultLocation == false
        [Fact]
        public async Task Create_Returns400_WhenUseDefaultFalseAndNoLocation()
        {
            var ctx = NewContext(nameof(Create_Returns400_WhenUseDefaultFalseAndNoLocation));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var client = new User { UserId = 3, FullName = "Client 3", Address = "A" };
            var caregiverUser = new User { UserId = 30, FullName = "Care", Role = "Caregiver" };
            var caregiver = new Caregiver { CaregiverId = 7, UserId = caregiverUser.UserId };
            ctx.Users.AddRange(client, caregiverUser);
            ctx.Caregivers.Add(caregiver);
            await ctx.SaveChangesAsync();

            userRepo.Setup(r => r.GetByIdAsync(3)).ReturnsAsync(client);
            availRepo.Setup(r => r.IsAvailableAsync(7, It.IsAny<DateTime>(), It.IsAny<DateTime>())).ReturnsAsync(true);

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(3)
            };

            var model = new AppointmentCreateRequestDto
            {
                CaregiverId = 7,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping",
                UseDefaultLocation = false,
                Location = null
            };

            var result = await controller.CreateAppointment(model, null);
            var bad = Assert.IsType<BadRequestObjectResult>(result);
            Assert.Equal(StatusCodes.Status400BadRequest, bad.StatusCode);
            Assert.IsType<ValidationProblemDetails>(bad.Value);
        }

        // READ (Edit GET) — Positive
        [Fact]
        public async Task GetEdit_ReturnsOk_ForExistingAppointment()
        {
            var ctx = NewContext(nameof(GetEdit_ReturnsOk_ForExistingAppointment));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var client = new User { UserId = 4, FullName = "Client 4", Address = "A" };
            var appt = new Appointment
            {
                AppointmentId = 100,
                ClientId = 4,
                CaregiverId = 8,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping"
            };
            ctx.Users.Add(client);
            ctx.Appointments.Add(appt);
            await ctx.SaveChangesAsync();

            apptRepo.Setup(r => r.GetByIdAsync(100)).ReturnsAsync(appt);
            userRepo.Setup(r => r.GetByIdAsync(4)).ReturnsAsync(client);
            availRepo.Setup(r => r.GetAvailableCaregiversAsync(It.IsAny<DateTime>(), It.IsAny<DateTime>()))
                    .ReturnsAsync(Array.Empty<Caregiver>());

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(4)
            };

            var result = await controller.GetAppointmentForEdit(100);
            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(StatusCodes.Status200OK, ok.StatusCode);
        }

        // READ (Edit GET) — Negative: not found
        [Fact]
        public async Task GetEdit_Returns404_WhenAppointmentNotFound()
        {
            var ctx = NewContext(nameof(GetEdit_Returns404_WhenAppointmentNotFound));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(5)
            };

            // GetByIdAsync throws KeyNotFoundException in repository, but controller catches and returns NotFound when null
            apptRepo.Setup(r => r.GetByIdAsync(999)).ReturnsAsync((Appointment)null!);

            var result = await controller.GetAppointmentForEdit(999);
            var notFound = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal(StatusCodes.Status404NotFound, notFound.StatusCode);
        }

        // UPDATE — Positive
        [Fact]
        public async Task Edit_ReturnsOk_OnValidUpdate_ByOwner()
        {
            var ctx = NewContext(nameof(Edit_ReturnsOk_OnValidUpdate_ByOwner));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var client = new User { UserId = 6, FullName = "Client 6", Address = "A" };
            var caregiverUser = new User { UserId = 60, FullName = "Care", Role = "Caregiver" };
            var caregiver = new Caregiver { CaregiverId = 11, UserId = caregiverUser.UserId };
            var appt = new Appointment
            {
                AppointmentId = 200,
                ClientId = 6,
                CaregiverId = caregiver.CaregiverId,
                DateTime = DateTime.UtcNow.AddDays(2),
                Task = "shopping"
            };
            ctx.Users.AddRange(client, caregiverUser);
            ctx.Caregivers.Add(caregiver);
            ctx.Appointments.Add(appt);
            await ctx.SaveChangesAsync();

            apptRepo.Setup(r => r.GetByIdAsync(200)).ReturnsAsync(appt);
            userRepo.Setup(r => r.GetByIdAsync(6)).ReturnsAsync(client);
            availRepo.Setup(r => r.IsAvailableAsync(caregiver.CaregiverId, It.IsAny<DateTime>(), It.IsAny<DateTime>()))
                    .ReturnsAsync(true);
            apptRepo.Setup(r => r.UpdateAsync(It.IsAny<Appointment>())).Returns(Task.CompletedTask);

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(6)
            };

            var update = new AppointmentUpdateRequestDto
            {
                AppointmentId = 200,
                CaregiverId = caregiver.CaregiverId,
                DateTime = DateTime.UtcNow.AddDays(3),
                Task = "household chores",
                UseDefaultLocation = true
            };

            var result = await controller.EditAppointment(200, update, null);
            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(StatusCodes.Status200OK, ok.StatusCode);
        }

        // UPDATE — Negative: id mismatch
        [Fact]
        public async Task Edit_Returns400_WhenIdMismatch()
        {
            var ctx = NewContext(nameof(Edit_Returns400_WhenIdMismatch));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(7)
            };

            var update = new AppointmentUpdateRequestDto
            {
                AppointmentId = 123,
                CaregiverId = 1,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping",
                UseDefaultLocation = true
            };

            var result = await controller.EditAppointment(456, update, null);
            var bad = Assert.IsType<BadRequestObjectResult>(result);
            Assert.Equal(StatusCodes.Status400BadRequest, bad.StatusCode);
        }

        // UPDATE — Negative: not owned by user
        [Fact]
        public async Task Edit_Returns404_WhenNotOwnedByClient()
        {
            var ctx = NewContext(nameof(Edit_Returns404_WhenNotOwnedByClient));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var owner = new User { UserId = 8, FullName = "Owner", Address = "A" };
            var other = new User { UserId = 88, FullName = "Other", Address = "B" };
            var caregiverUser = new User { UserId = 80, FullName = "Care", Role = "Caregiver" };
            var caregiver = new Caregiver { CaregiverId = 22, UserId = caregiverUser.UserId };

            var appt = new Appointment
            {
                AppointmentId = 300,
                ClientId = owner.UserId,
                CaregiverId = caregiver.CaregiverId,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "task"
            };
            ctx.Users.AddRange(owner, other, caregiverUser);
            ctx.Caregivers.Add(caregiver);
            ctx.Appointments.Add(appt);
            await ctx.SaveChangesAsync();

            apptRepo.Setup(r => r.GetByIdAsync(300)).ReturnsAsync(appt);
            userRepo.Setup(r => r.GetByIdAsync(other.UserId)).ReturnsAsync(other);
            availRepo.Setup(r => r.IsAvailableAsync(It.IsAny<int>(), It.IsAny<DateTime>(), It.IsAny<DateTime>()))
                    .ReturnsAsync(true);

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(other.UserId)
            };

            var update = new AppointmentUpdateRequestDto
            {
                AppointmentId = 300,
                CaregiverId = caregiver.CaregiverId,
                DateTime = DateTime.UtcNow.AddDays(2),
                Task = "updated",
                UseDefaultLocation = true
            };

            var result = await controller.EditAppointment(300, update, null);
            var notFound = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal(StatusCodes.Status404NotFound, notFound.StatusCode);
        }

        // DELETE — Positive
        [Fact]
        public async Task Delete_ReturnsOk_WhenOwnedAndExists()
        {
            var ctx = NewContext(nameof(Delete_ReturnsOk_WhenOwnedAndExists));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var me = new User { UserId = 9, FullName = "Me", Address = "A" };
            var appt = new Appointment
            {
                AppointmentId = 400,
                ClientId = 9,
                CaregiverId = 1,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping"
            };
            ctx.Users.Add(me);
            ctx.Appointments.Add(appt);
            await ctx.SaveChangesAsync();

            apptRepo.Setup(r => r.GetByIdAsync(400)).ReturnsAsync(appt);
            apptRepo.Setup(r => r.DeleteAsync(400)).Returns(Task.CompletedTask);

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(9)
            };

            var result = await controller.DeleteAppointment(400);
            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(StatusCodes.Status200OK, ok.StatusCode);
        }

        // DELETE — Negative: not owned
        [Fact]
        public async Task Delete_Returns404_WhenNotOwned()
        {
            var ctx = NewContext(nameof(Delete_Returns404_WhenNotOwned));
            var apptRepo = new Mock<IAppointmentRepository>();
            var availRepo = new Mock<IAvailabilityRepository>();
            var userRepo = new Mock<IUserRepository>();
            var logger = Mock.Of<ILogger<AppointmentApiController>>();

            var owner = new User { UserId = 12, FullName = "Owner", Address = "A" };
            var other = new User { UserId = 13, FullName = "Other", Address = "B" };
            var appt = new Appointment
            {
                AppointmentId = 500,
                ClientId = owner.UserId,
                CaregiverId = 1,
                DateTime = DateTime.UtcNow.AddDays(1),
                Task = "shopping"
            };
            ctx.Users.AddRange(owner, other);
            ctx.Appointments.Add(appt);
            await ctx.SaveChangesAsync();

            apptRepo.Setup(r => r.GetByIdAsync(500)).ReturnsAsync(appt);

            var controller = new AppointmentApiController(ctx, apptRepo.Object, availRepo.Object, userRepo.Object, logger)
            {
                ControllerContext = WithUser(other.UserId)
            };

            var result = await controller.DeleteAppointment(500);
            var notFound = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal(StatusCodes.Status404NotFound, notFound.StatusCode);
        }
    }
}
  
