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
    }
}
