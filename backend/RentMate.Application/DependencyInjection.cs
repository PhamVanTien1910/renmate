using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using AutoMapper;
using RentMate.Application.Services.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Services.Users;
using RentMate.Application.Services.Admin;
using RentMate.Application.Services.VNPayOrder;
using RentMate.Application.Services.Bookings;
using RentMate.Application.Services.Catalog;
using RentMate.Application.Services.Favorites;
using RentMate.Application.Services.Feedbacks;
using RentMate.Application.Services.Interactions;
using RentMate.Application.Services.Lifestyles;
using RentMate.Application.Services.Notifications;
using RentMate.Application.Services.Payments;
using RentMate.Application.Services.Preferences;
using RentMate.Application.Services.Preorders;
using RentMate.Application.Services.Rentals;
using RentMate.Application.Services.Reports;
using RentMate.Application.Services.Roommates;
using RentMate.Application.Services.Rooms;
using RentMate.Application.Services.Wallets;
using RentMate.Application.Services.Amenities;
using RentMate.Application.Services.Locations;
using RentMate.Application.Services.Upload;
using RentMate.Application.Services.Storage;
using RentMate.Application.Services.Translate;
using RentMate.Application.Services.Blogs;
using RentMate.Application.Services.AdminManagement;
using RentMate.Application.Services.Contracts;
using RentMate.Application.Services.Search;
using RentMate.Application.Services.Messages;
using RentMate.Application.Services.TenantReviews;
using RentMate.Application.Services.Moderation;
using RentMate.Application.Services.Vip;
using RentMate.Application.Services.Finance;

namespace RentMate.Infrastructure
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
                    OnMessageReceived = context =>
                    {
                        var accessToken = context.Request.Query["access_token"];
                        var path = context.HttpContext.Request.Path;
                        if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
                        {
                            context.Token = accessToken;
                        }
                        return Task.CompletedTask;
                    },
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
