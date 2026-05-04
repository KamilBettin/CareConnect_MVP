using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;
using CareConnect_MVP.Controllers.Api;
using CareConnect_MVP.DTOs;
using CareConnect_MVP.Services;
using Microsoft.Extensions.Logging;
using System.Collections.Generic;
using System;
using System.Linq;

namespace CareConnect.Tests.Controllers
{
    public class CaregiverApiControllerTests
    {
        private static ClaimsPrincipal MakeCaregiverPrincipal(int userId, string role = "Caregiver", int? caregiverId = null)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
                new Claim(ClaimTypes.Role, role)
            };
            if (caregiverId.HasValue)
                claims.Add(new Claim("CaregiverId", caregiverId.Value.ToString()));

            return new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth"));
        }

        private static ControllerContext MakeControllerContext(ClaimsPrincipal principal)
        {
            var httpContext = new DefaultHttpContext { User = principal };
            return new ControllerContext { HttpContext = httpContext };
        }
        // Dashboard positive
        [Fact]
        public async Task GetDashboard_OwnedCaregiver_ReturnsOk()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetDashboardAsync(1, null))
                .ReturnsAsync(new { statusMessage = "Dashboard loaded successfully" });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetDashboard(null);
            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.NotNull(ok.Value);
        }

        // Dashboard negative
        [Fact]
        public async Task GetDashboard_NoCaregiverFound_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetDashboardAsync(1, null))
                .ReturnsAsync((object?)null);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetDashboard(null);
            Assert.IsType<NotFoundObjectResult>(result);
        }

        //Test 1: GetAvailability positive
        [Fact]
        public async Task GetAvailability_ReturnsSlotsForCaregiver()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetAvailabilityAsync(1))
                .ReturnsAsync(new List<AvailabilityDto>
                {
                    new AvailabilityDto { Id = 1, StartTime = DateTime.UtcNow, EndTime = DateTime.UtcNow.AddHours(1) }
                });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetAvailability();
            var ok = Assert.IsType<OkObjectResult>(result.Result);
            var slots = Assert.IsAssignableFrom<IEnumerable<AvailabilityDto>>(ok.Value);
            Assert.Single(slots);
        }

        // Test 2: GetAvailability negative

        [Fact]
        public async Task GetAvailability_NoCaregiverFound_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetAvailabilityAsync(2))
                .ReturnsAsync((IEnumerable<AvailabilityDto>?)null);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(2))
            };

            var result = await controller.GetAvailability();
            Assert.IsType<NotFoundObjectResult>(result.Result);
        }

        //Test 3: GetAvailabilityById positive
        [Fact]
        public async Task GetAvailabilityById_OwnedSlot_ReturnsSlot()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetAvailabilityByIdAsync(1, 5))
                .ReturnsAsync(new AvailabilityDto { Id = 5, StartTime = DateTime.UtcNow, EndTime = DateTime.UtcNow.AddHours(1) });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetAvailabilityById(5);
            var ok = Assert.IsType<OkObjectResult>(result.Result);
            var dto = Assert.IsType<AvailabilityDto>(ok.Value);
            Assert.Equal(5, dto.Id);
        }

        //Test 4: GetAvailabilityById negative
        [Fact]
        public async Task GetAvailabilityById_NotOwned_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetAvailabilityByIdAsync(1, 5))
                .ReturnsAsync((AvailabilityDto?)null);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetAvailabilityById(5);
            Assert.IsType<NotFoundObjectResult>(result.Result);
        }
        // 5. AddAvailability positive
        [Fact]
        public async Task AddAvailability_Valid_ReturnsCreated()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.AddAvailabilityAsync(1, It.IsAny<AvailabilitySlotCreateDto>()))
                .ReturnsAsync(new AvailabilityDto
                {
                    Id = 1,
                    StartTime = DateTime.UtcNow,
                    EndTime = DateTime.UtcNow.AddHours(1),
                    Notes = "Valid slot"
                });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var dto = new AvailabilitySlotCreateDto
            {
                StartTime = DateTime.UtcNow,
                EndTime = DateTime.UtcNow.AddHours(1),
                Notes = "Valid slot"
            };

            var result = await controller.AddAvailability(dto);
            Assert.IsType<CreatedAtActionResult>(result.Result);
        }

        // 6. AddAvailability negative
        [Fact]
        public async Task AddAvailability_InvalidTime_ReturnsConflict()
        {
            var mockService = new Mock<ICaregiverService>();
            // Simulate service returning null when validation fails
            mockService.Setup(s => s.AddAvailabilityAsync(1, It.IsAny<AvailabilitySlotCreateDto>()))
                .ReturnsAsync((AvailabilityDto?)null);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var dto = new AvailabilitySlotCreateDto
            {
                StartTime = DateTime.UtcNow.AddHours(2),
                EndTime = DateTime.UtcNow.AddHours(1),
                Notes = "Invalid slot"
            };

            var result = await controller.AddAvailability(dto);
            Assert.IsType<ConflictObjectResult>(result.Result);
        }

        // 7. UpdateAvailability positive
        [Fact]
        public async Task UpdateAvailability_OwnedSlot_ReturnsNoContent()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.UpdateAvailabilityAsync(1, 5, It.IsAny<AvailabilitySlotUpdateDto>()))
                .ReturnsAsync(true);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var dto = new AvailabilitySlotUpdateDto
            {
                Id = 5,
                StartTime = DateTime.UtcNow,
                EndTime = DateTime.UtcNow.AddHours(1),
                Notes = "Updated slot"
            };

            var result = await controller.UpdateAvailability(5, dto);
            Assert.IsType<NoContentResult>(result);
        }

        // 8. UpdateAvailability negative
        [Fact]
        public async Task UpdateAvailability_NotOwned_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            // Simulate service returning false when slot not found or not owned
            mockService.Setup(s => s.UpdateAvailabilityAsync(1, 5, It.IsAny<AvailabilitySlotUpdateDto>()))
                .ReturnsAsync(false);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var dto = new AvailabilitySlotUpdateDto
            {
                Id = 5,
                StartTime = DateTime.UtcNow,
                EndTime = DateTime.UtcNow.AddHours(1),
                Notes = "Attempted update"
            };

            var result = await controller.UpdateAvailability(5, dto);
            Assert.IsType<NotFoundObjectResult>(result);
        }

        // 9. DeleteAvailability (Caregiver role, owned slot → returns Ok)
        [Fact]
        public async Task DeleteAvailability_CaregiverOwnedSlot_ReturnsOk()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.DeleteAvailabilityAsync(1, It.IsAny<ClaimsPrincipal>(), 5))
                .ReturnsAsync(new AvailabilityDto
                {
                    Id = 5,
                    StartTime = DateTime.UtcNow,
                    EndTime = DateTime.UtcNow.AddHours(1),
                    Notes = "Owned slot"
                });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1, "Caregiver", caregiverId: 10))
            };

            var result = await controller.DeleteAvailability(5);

            var ok = Assert.IsType<OkObjectResult>(result);
            var dto = Assert.IsType<AvailabilityDto>(ok.Value);
            Assert.Equal(5, dto.Id);
        }

        // 10. DeleteAvailability (slot not found → returns NotFound)
        [Fact]
        public async Task DeleteAvailability_SlotNotFound_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            // Simulate service returning null when slot not found
            mockService.Setup(s => s.DeleteAvailabilityAsync(1, It.IsAny<ClaimsPrincipal>(), 99))
                .ReturnsAsync((AvailabilityDto?)null);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1, "Caregiver", caregiverId: 10))
            };

            var result = await controller.DeleteAvailability(99);
            Assert.IsType<NotFoundObjectResult>(result);
        }

        // 11. GetCalendar (positive case)
        [Fact]
        public async Task GetCalendar_OwnedCaregiver_ReturnsOkWithData()
        {
            var mockService = new Mock<ICaregiverService>();

            // Arrange: mock service to return a populated CaregiverCalendarDto
            mockService.Setup(s => s.GetCalendarAsync(1))
                .ReturnsAsync(new CaregiverCalendarDto
                {
                    CaregiverId = 10,
                    CaregiverName = "Caregiver User",
                    AvailabilitySlots = new List<AvailabilityDto>
                    {
                        new AvailabilityDto
                        {
                            Id = 1,
                            StartTime = DateTime.UtcNow,
                            EndTime = DateTime.UtcNow.AddHours(1),
                            Notes = "Morning slot"
                        }
                    },
                    Appointments = new List<AppointmentDto>
                    {
                        new AppointmentDto
                        {
                            AppointmentId = 42,
                            CaregiverId = 10,
                            ClientId = 2,
                            DateTime = DateTime.UtcNow.AddDays(1),
                            Task = "Daily care",
                            ClientName = "Client A"
                        }
                    }
                });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            // Act
            var result = await controller.GetCalendar();

            // Assert
            var ok = Assert.IsType<OkObjectResult>(result.Result);   // <-- use .Result
            var dto = Assert.IsType<CaregiverCalendarDto>(ok.Value);

            Assert.Equal("Caregiver User", dto.CaregiverName);
            Assert.Single(dto.AvailabilitySlots);
            Assert.Single(dto.Appointments);
        }



        // AppointmentDetails positive
        [Fact]
        public async Task GetAppointmentDetails_OwnedAppointment_ReturnsOk()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetAppointmentDetailsAsync(1, 42))
                .ReturnsAsync(new AppointmentDto
                {
                    AppointmentId = 42,
                    CaregiverId = 10,
                    ClientId = 2,
                    Task = "Daily care"
                });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetAppointmentDetails(42);
            var ok = Assert.IsType<OkObjectResult>(result.Result);
            var dto = Assert.IsType<AppointmentDto>(ok.Value);
            Assert.Equal(42, dto.AppointmentId);
        }

        // AppointmentDetails negative
        [Fact]
        public async Task GetAppointmentDetails_NotOwned_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetAppointmentDetailsAsync(1, 99))
                .ReturnsAsync((AppointmentDto?)null);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetAppointmentDetails(99);
            Assert.IsType<NotFoundObjectResult>(result.Result);
        }

        // Profile positive
        [Fact]
        public async Task GetCaregiverProfile_Valid_ReturnsOk()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetProfileAsync(1))
                .ReturnsAsync(new UserProfileDto
                {
                    UserId = 1,
                    FullName = "Caregiver User",
                    Email = "caregiver@example.com"
                });

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetCaregiverProfile();
            var ok = Assert.IsType<OkObjectResult>(result.Result);
            var dto = Assert.IsType<UserProfileDto>(ok.Value);
            Assert.Equal("Caregiver User", dto.FullName);
        }

        // Profile negative
        [Fact]
        public async Task GetCaregiverProfile_NotFound_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.GetProfileAsync(1))
                .ReturnsAsync((UserProfileDto?)null);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var result = await controller.GetCaregiverProfile();
            Assert.IsType<NotFoundObjectResult>(result.Result);
        }

        // EditCaregiverProfile positive
        [Fact]
        public async Task EditCaregiverProfile_ValidUpdate_ReturnsOk()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.UpdateProfileAsync(1, It.IsAny<UpdateUserProfileRequest>()))
                .ReturnsAsync(true);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var request = new UpdateUserProfileRequest
            {
                FullName = "Updated Name",
                Email = "updated@example.com"
            };

            var result = await controller.EditCaregiverProfile(request);
            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Contains("Profile updated successfully", ok.Value!.ToString());
        }

        // EditCaregiverProfile negative
        [Fact]
        public async Task EditCaregiverProfile_UserNotFound_ReturnsNotFound()
        {
            var mockService = new Mock<ICaregiverService>();
            mockService.Setup(s => s.UpdateProfileAsync(1, It.IsAny<UpdateUserProfileRequest>()))
                .ReturnsAsync(false);

            var controller = new CaregiverApiController(mockService.Object, Mock.Of<ILogger<CaregiverApiController>>())
            {
                ControllerContext = MakeControllerContext(MakeCaregiverPrincipal(1))
            };

            var request = new UpdateUserProfileRequest { FullName = "Name" };

            var result = await controller.EditCaregiverProfile(request);
            Assert.IsType<NotFoundObjectResult>(result);
        }

    }
}




