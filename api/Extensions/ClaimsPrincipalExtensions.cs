using System;
using System.Security.Claims;

namespace CareConnect_MVP.Extensions
{
/// Returns the authenticated user's numeric ID from claims, or throws if missing/invalid
/// Preferred when you have global exception handling that converts exceptions to ProblemDetails.
    public static class ClaimsPrincipalExtensions
    {
        
 /// <summary>
        /// Tries common claim types for the app's numeric user ID:
        /// - NameIdentifier (standard)
        /// - "sub" (OIDC/JWT subject)
        /// - "userId"/"UserId" (customs sometimes used in apps)
        /// </summary>
        private static Claim? FindUserIdClaim(this ClaimsPrincipal user)
        {
            return user.FindFirst(ClaimTypes.NameIdentifier)
                ?? user.FindFirst("sub")
                ?? user.FindFirst("userId")
                ?? user.FindFirst("UserId");
        }

        // Returns the numeric user ID or throws if not present/invalid.
        public static int GetUserIdOrThrow(this ClaimsPrincipal user)
        {
            if (user is null)
                throw new ArgumentNullException(nameof(user), "ClaimsPrincipal cannot be null.");

            var idClaim = user.FindUserIdClaim();
            if (idClaim is not null && int.TryParse(idClaim.Value, out var uid))
                return uid;

            throw new InvalidOperationException("Invalid or missing user id in token.");
        }

        // Tries to get the numeric user ID without throwing.
        public static bool TryGetUserId(this ClaimsPrincipal user, out int userId)
        {
            userId = 0;
            if (user is null) return false;

            var idClaim = user.FindUserIdClaim();
            return idClaim is not null && int.TryParse(idClaim.Value, out userId);
        }

        // Returns user ID if present, otherwise the provided default value.
        public static int GetUserIdOrDefault(this ClaimsPrincipal user, int defaultValue = 0)
        {
            return user is not null && user.TryGetUserId(out var uid) ? uid : defaultValue;
        }

        // CaregiverId helper for endpoints that authorize/operate by caregiver entity id.
        // Keeps custom claim parsing in one place.
        public static bool TryGetCaregiverId(this ClaimsPrincipal user, out int caregiverId)
        {
            caregiverId = 0;
            if (user is null) return false;

            var claim =
                user.FindFirst("CaregiverId") ??
                user.FindFirst("caregiverId") ??
                user.FindFirst("caregiver_id"); // in case token uses different casing/style

            return claim is not null && int.TryParse(claim.Value, out caregiverId);
        }

        // Optional: generic helper to check role presence (avoids null/empty checks in controllers)
        public static bool IsInRoleSafe(this ClaimsPrincipal user, string role)
        {
            if (user is null || string.IsNullOrWhiteSpace(role)) return false;
            return user.IsInRole(role);
        }
    }
}    