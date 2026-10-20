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
            services.AddScoped<DotnetBoilerplate.Application.Services.Tenant.ITenantService, DotnetBoilerplate.Infrastructure.Services.TenantService>();
            services.AddScoped<DotnetBoilerplate.Application.Services.Landlord.ILandlordService, DotnetBoilerplate.Infrastructure.Services.LandlordService>();
            return services;
        }
    }
}
