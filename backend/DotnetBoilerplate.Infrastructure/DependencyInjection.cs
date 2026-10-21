using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Infrastructure.Repositories;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Application.Services.Landlord;
using DotnetBoilerplate.Infrastructure.Services;


namespace DotnetBoilerplate.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructureDI(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddDbContext<DataContext>(options =>
            {
                var connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
                options.UseNpgsql(connectionString, npgsqlOptions =>
                {
                    npgsqlOptions.MigrationsAssembly(typeof(DataContext).Assembly.FullName);
                });
            });
            services.AddScoped<IUnitOfWork, UnitOfWork>();
            services.AddScoped<IUserRepository, UserRepository>();
            services.AddScoped<IRoleRepository, RoleRepository>();
            services.AddScoped<IOrderRepositoty, OrderRepository>();
            services.AddScoped<IRoomRepository, RoomRepository>();
            services.AddScoped<IRentalRepository, RentalRepository>();
            services.AddScoped<IAmenityRepository, AmenityRepository>();
            services.AddScoped<IFavoriteRoomRepository, FavoriteRoomRepository>();
            services.AddScoped<IUserRoomInteractionRepository, UserRoomInteractionRepository>();
            services.AddScoped<ILifestyleProfileRepository, LifestyleProfileRepository>();
            services.AddScoped<IInterestRepository, InterestRepository>();
            services.AddScoped<IUserInterestRepository, UserInterestRepository>();
            services.AddScoped<IUserLanguageRepository, UserLanguageRepository>();
            services.AddScoped<IUserPreferenceRepository, UserPreferenceRepository>();
            services.AddScoped<IUserPreferenceDistrictRepository, UserPreferenceDistrictRepository>();
            services.AddScoped<IUserPreferenceAmenityRepository, UserPreferenceAmenityRepository>();
            services.AddScoped<IRoommateMatchRepository, RoommateMatchRepository>();
            services.AddScoped<IRoommateRatingRepository, RoommateRatingRepository>();
            services.AddScoped<IPreorderRepository, PreorderRepository>();
            services.AddScoped<IRoomRentalPeriodRepository, RoomRentalPeriodRepository>();
            services.AddScoped<IFeedbackRepository, FeedbackRepository>();
            services.AddScoped<IWalletRepository, WalletRepository>();
            services.AddScoped<IWalletTransactionRepository, WalletTransactionRepository>();
            services.AddScoped<INotificationRepository, NotificationRepository>();
            services.AddScoped<IReportRepository, ReportRepository>();
            services.AddScoped<ILocationRepository, LocationRepository>();
            services.AddScoped<IBlogPostRepository, BlogPostRepository>();
            services.AddScoped<IBlogCategoryRepository, BlogCategoryRepository>();
            services.AddScoped<IBlogTagRepository, BlogTagRepository>();
            services.AddScoped<IModerationQueueRepository, ModerationQueueRepository>();
            services.AddScoped<IModeratorLogRepository, ModeratorLogRepository>();
            services.AddScoped<IUserWarningRepository, UserWarningRepository>();
            services.AddScoped<IMessageRepository, MessageRepository>();
            services.AddScoped<ITenantReviewRepository, TenantReviewRepository>();
            services.AddScoped<ICitizenCardVerificationRepository, CitizenCardVerificationRepository>();
            services.AddScoped<IVipPackageRepository, VipPackageRepository>();
            services.AddScoped<IUserVipPurchaseRepository, UserVipPurchaseRepository>();
            services.AddScoped<IPaymentOrderRepository, PaymentOrderRepository>();
            services.AddScoped<ISystemSettingRepository, SystemSettingRepository>();
            services.AddScoped<IPlatformLedgerEntryRepository, PlatformLedgerEntryRepository>();
            services.AddScoped<ILandlordService, LandlordService>();
            return services;
        }

    }
}
