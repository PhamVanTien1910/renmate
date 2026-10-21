using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Services.Common
{
    public static class CurrentUserExtensions
    {
        // Active user ID, or the demo tenant so the frontend works without logging in during development
        public static Guid GetEffectiveUserId(this ICurrentUserService currentUserService)
        {
            return currentUserService.CurrentUserId ?? DatabaseSeeder.DemoTenantId;
        }
    }
}
