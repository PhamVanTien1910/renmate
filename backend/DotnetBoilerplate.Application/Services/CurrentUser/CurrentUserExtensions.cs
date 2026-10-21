using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Application.Services.CurrentUser
{
    public static class CurrentUserExtensions
    {
        /// <summary>Seeded demo tenant, used when no one is logged in during development.</summary>
        public static readonly Guid DemoTenantId = Guid.Parse("11111111-1111-1111-1111-111111111111");

        // Active user ID, or the demo tenant so the frontend works without logging in
        public static Guid GetEffectiveUserId(this ICurrentUserService currentUserService)
        {
            return currentUserService.CurrentUserId ?? DemoTenantId;
        }

        // Logged-in user ID; throws 403 unless the JWT role is one of the allowed roles
        public static Guid EnsureRole(this ICurrentUserService currentUserService, params UserRoleEnum[] allowedRoles)
        {
            var userId = currentUserService.UserId;
            if (!Enum.TryParse<UserRoleEnum>(currentUserService.UserRole, true, out var role) || !allowedRoles.Contains(role))
            {
                throw new AuthorizationException("Bạn không có quyền thực hiện thao tác này");
            }
            return userId;
        }
    }
}
