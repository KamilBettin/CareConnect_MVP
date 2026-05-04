using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Xunit;
using CareConnect_MVP.Models; // <-- where your User entity lives

namespace CareConnect.Tests.Models
{
    public class UserTests
    {
        // --- Helper for model validation ---
        private IList<ValidationResult> ValidateModel(User user)
        {
            var results = new List<ValidationResult>();
            var context = new ValidationContext(user);
            Validator.TryValidateObject(user, context, results, true);
            return results;
        }

        //
        // --- Password Tests ---
        //

        [Fact]
        public void SetPassword_ShouldGenerateSaltAndHash()
        {
            var user = new User();

            user.SetPassword("Test123!");

            Assert.False(string.IsNullOrWhiteSpace(user.PasswordSalt));
            Assert.False(string.IsNullOrWhiteSpace(user.PasswordHash));
            Assert.NotEqual("Test123!", user.PasswordHash); // must not store plain password
        }

        [Fact]
        public void VerifyPassword_CorrectPassword_ReturnsTrue()
        {
            var user = new User();
            user.SetPassword("Secret123");

            bool result = user.VerifyPassword("Secret123");

            Assert.True(result);
        }

        [Fact]
        public void VerifyPassword_WrongPassword_ReturnsFalse()
        {
            var user = new User();
            user.SetPassword("CorrectPass");

            bool result = user.VerifyPassword("WrongPass");

            Assert.False(result);
        }

        [Fact]
        public void VerifyPassword_MissingSalt_ReturnsFalse()
        {
            var user = new User
            {
                PasswordSalt = string.Empty,
                PasswordHash = "anything"
            };

            Assert.False(user.VerifyPassword("123"));
        }

        //
        // --- Validation Tests ---
        //

        [Theory]
        [InlineData("Client")]
        [InlineData("Caregiver")]
        [InlineData("Admin")]
        public void Role_ValidValues_PassesValidation(string role)
        {
            var user = new User
            {
                Role = role,
                FullName = "Test User",
                Phone = "12345678",
                Address = "Test Street 1",
                Email = "test@example.com"
            };

            var results = ValidateModel(user);

            Assert.Empty(results);
        }

        [Fact]
        public void Role_InvalidValue_FailsValidation()
        {
            var user = new User { Role = "SuperUser" };
            var results = ValidateModel(user);

            Assert.Contains(results, r => r.ErrorMessage!.Contains("Role must be Client, Caregiver or Admin"));
        }

        [Fact]
        public void Email_InvalidFormat_FailsValidation()
        {
            var user = new User
            {
                Email = "not-an-email",
                Role = "Client"
            };
            var results = ValidateModel(user);

            Assert.Contains(results, r => r.MemberNames.Contains("Email"));
        }

        [Fact]
        public void Phone_InvalidFormat_FailsValidation()
        {
            var user = new User
            {
                Phone = "not-a-phone",
                Role = "Client"
            };
            var results = ValidateModel(user);

            Assert.Contains(results, r => r.MemberNames.Contains("Phone"));
        }

        [Fact]
        public void Role_Missing_FailsValidation()
        {
            var user = new User { Role = "" };
            var results = ValidateModel(user);

            Assert.Contains(results, r => r.MemberNames.Contains("Role"));
        }
    }
}
