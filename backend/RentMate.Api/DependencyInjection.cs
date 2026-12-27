using RentMate.Api.Services;
using RentMate.Application.Services.Messages;
using RentMate.Infrastructure;

namespace RentMate.Api
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddAppDI(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddApplicationDI(configuration)
                    .AddInfrastructureDI(configuration);
            services.AddSingleton<IConnectionTracker, InMemoryConnectionTracker>();
            services.AddScoped<IChatRealtimeNotifier, SignalRChatRealtimeNotifier>();
            return services;
        }
    }
}
