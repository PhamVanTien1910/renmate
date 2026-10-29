using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using AutoMapper;
using DotnetBoilerplate.Application.Services.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Users;
using DotnetBoilerplate.Application.Services.Admin;
using DotnetBoilerplate.Application.Services.VNPayOrder;
using DotnetBoilerplate.Application.Services.Bookings;
using DotnetBoilerplate.Application.Services.Catalog;
using DotnetBoilerplate.Application.Services.Favorites;
using DotnetBoilerplate.Application.Services.Feedbacks;
using DotnetBoilerplate.Application.Services.Interactions;
using DotnetBoilerplate.Application.Services.Lifestyles;
using DotnetBoilerplate.Application.Services.Notifications;
using DotnetBoilerplate.Application.Services.Payments;
using DotnetBoilerplate.Application.Services.Preferences;
using DotnetBoilerplate.Application.Services.Preorders;
using DotnetBoilerplate.Application.Services.Rentals;
using DotnetBoilerplate.Application.Services.Reports;
using DotnetBoilerplate.Application.Services.Roommates;
using DotnetBoilerplate.Application.Services.Rooms;
using DotnetBoilerplate.Application.Services.Wallets;
using DotnetBoilerplate.Application.Services.Amenities;
using DotnetBoilerplate.Application.Services.Locations;
using DotnetBoilerplate.Application.Services.Upload;
using DotnetBoilerplate.Application.Services.Storage;
using DotnetBoilerplate.Application.Services.Translate;
using DotnetBoilerplate.Application.Services.Blogs;
using DotnetBoilerplate.Application.Services.AdminManagement;
using DotnetBoilerplate.Application.Services.Contracts;
using DotnetBoilerplate.Application.Services.Search;
using DotnetBoilerplate.Application.Services.Messages;
using DotnetBoilerplate.Application.Services.TenantReviews;
using DotnetBoilerplate.Application.Services.Moderation;
using DotnetBoilerplate.Application.Services.Vip;
using DotnetBoilerplate.Application.Services.Finance;

namespace DotnetBoilerplate.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddApplicationDI(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddAutoMapper(typeof(DependencyInjection).Assembly);
            services.AddScoped<IUserService, UserService>();
            services.AddScoped<IAuthService, AuthService>();
            services.AddScoped<IAdminService, AdminService>();
            services.AddScoped<ICurrentUserService, CurrentUserService>();
            services.AddScoped<IVNPayOrderService, VNPayOrderService>();
            services.AddSingleton<ICompatibilityCalculator, CompatibilityCalculator>();
            services.AddScoped<IPaymentLinkProvider, MockPayOsPaymentLinkProvider>();
            services.AddScoped<ICatalogService, CatalogService>();
            services.AddScoped<IRoomQueryService, RoomQueryService>();
            services.AddScoped<IRentalQueryService, RentalQueryService>();
            services.AddScoped<IFavoriteService, FavoriteService>();
            services.AddScoped<IRoomInteractionService, RoomInteractionService>();
            services.AddScoped<ILifestyleService, LifestyleService>();
            services.AddScoped<IUserPreferenceService, UserPreferenceService>();
            services.AddScoped<IRoommateService, RoommateService>();
            services.AddScoped<IRoommateRatingService, RoommateRatingService>();
            services.AddScoped<ITenantPreorderService, TenantPreorderService>();
            services.AddScoped<IBookingService, BookingService>();
            services.AddScoped<IFeedbackService, FeedbackService>();
            services.AddScoped<IWalletService, WalletService>();
            services.AddScoped<IAdminWalletService, AdminWalletService>();
            services.AddScoped<IVipService, VipService>();
            services.AddScoped<IAdminVipService, AdminVipService>();
            services.AddScoped<IAdminFinanceService, AdminFinanceService>();
            services.AddScoped<INotificationService, NotificationService>();
            services.AddScoped<IReportService, ReportService>();
            services.AddScoped<IAmenityService, AmenityService>();
            services.AddScoped<ILocationService, LocationService>();
            services.Configure<StorageSettings>(configuration.GetSection("Storage"));
            services.AddSingleton<IFileStorageService, MinioFileStorageService>();
            services.AddScoped<IUploadService, UploadService>();
            services.AddScoped<ITranslateService, TranslateService>();
            services.AddScoped<IBlogService, BlogService>();
            services.AddScoped<IAdminUserManagementService, AdminUserManagementService>();
            services.AddScoped<IAdminStatsService, AdminStatsService>();
            services.AddScoped<ISystemSettingsService, SystemSettingsService>();
            services.AddScoped<ICitizenCardVerificationService, CitizenCardVerificationService>();
            services.AddScoped<IRentalStatusService, RentalStatusService>();
            services.AddScoped<IRoomTenancyService, RoomTenancyService>();
            services.AddScoped<IRejectionInfoService, RejectionInfoService>();
            services.AddScoped<IRoomSearchService, RoomSearchService>();
            services.AddScoped<IMessageService, MessageService>();
            services.AddScoped<ITenantReviewService, TenantReviewService>();
            services.AddScoped<IRoommateSearchService, RoommateSearchService>();
            services.AddScoped<IModerationService, ModerationService>();


            var key = Encoding.ASCII.GetBytes(configuration.GetSection("JwtSettings:Secret").Value!);
            services.AddAuthentication(x =>
            {
                x.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                x.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            }).AddJwtBearer( x => 
            {
                x.RequireHttpsMetadata = false;
                x.SaveToken = true;
                x.TokenValidationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(key),
                    ValidateIssuer = false,
                    ValidateAudience = false,
                    NameClaimType = "user_id"
                };
                x.Events = new JwtBearerEvents
                {
                    OnAuthenticationFailed = context =>
                    {
                        if (context.Exception.GetType() == typeof(SecurityTokenExpiredException))
                        {
                            context.Response.Headers["Token-Expired"] = "true";
                        }
                        return Task.CompletedTask;
                    }
                };
            });
            return services;
        }
    }
}
