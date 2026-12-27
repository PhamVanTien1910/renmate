using RentMate.Api;
using RentMate.Api.Filters;
using RentMate.Api.Hubs;
using RentMate.Api.Json;
using RentMate.Api.Middlewares;
using RentMate.Api.Validators;
using RentMate.Application.Dtos;
using FluentValidation;
using Microsoft.OpenApi.Models;
using System.Reflection;

AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

var builder = WebApplication.CreateBuilder(args);

// Add CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// Add validation filter globally
builder.Services.AddControllers(options =>
{
    options.Filters.Add<ValidationFilter>();
}).AddJsonOptions(options =>
{
    options.JsonSerializerOptions.Converters.Add(new UtcDateTimeJsonConverter());
});

// Add validators from the current assembly
builder.Services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());

// Add Swagger/OpenAPI
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "RentMate", Version = "v1" });

    // Add JWT Bearer authorization to Swagger
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme." +
                      "Enter 'Bearer' [space] and then your token in the text input below." +
                      "Example: 'Bearer 12345abcdef'",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement()
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                },
                Scheme = "oauth2",
                Name = "Bearer",
                In = ParameterLocation.Header
            },
            new List<string>()
        }
    });
});

// Add HttpContextAccessor to access HTTP context
builder.Services.AddHttpContextAccessor();

// Add application DI for services
builder.Services.AddAppDI(builder.Configuration);
builder.Services.AddSignalR().AddJsonProtocol(options =>
{
    options.PayloadSerializerOptions.Converters.Add(new UtcDateTimeJsonConverter());
});

var app = builder.Build();

// Run database seeder for initial data
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<RentMate.Infrastructure.Migrations.Data.DataContext>();
    try
    {
        // Allow any user to review rooms without requiring a rental period
        await Microsoft.EntityFrameworkCore.RelationalDatabaseFacadeExtensions.ExecuteSqlRawAsync(
            context.Database,
            "ALTER TABLE feedback ALTER COLUMN rental_period_id DROP NOT NULL;");

        // Fix orders table user_id type to uuid for VNPay orders
        await Microsoft.EntityFrameworkCore.RelationalDatabaseFacadeExtensions.ExecuteSqlRawAsync(
            context.Database,
            "ALTER TABLE orders ALTER COLUMN user_id DROP NOT NULL; ALTER TABLE orders ALTER COLUMN user_id TYPE uuid USING NULL;");

        // Ensure VNPay payment method exists
        await Microsoft.EntityFrameworkCore.RelationalDatabaseFacadeExtensions.ExecuteSqlRawAsync(
            context.Database,
            "INSERT INTO payment_methods (\"Id\", name, created_at, updated_at) VALUES (1, 'VNPay', now(), now()) ON CONFLICT (\"Id\") DO NOTHING;");

        // Ensure demo roommates have SHARED preference so they appear as active roommate candidates
        await Microsoft.EntityFrameworkCore.RelationalDatabaseFacadeExtensions.ExecuteSqlRawAsync(
            context.Database,
            "UPDATE user_preferences SET room_type = 'SHARED' WHERE user_id IN ('44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555', '66666666-6666-6666-6666-666666666666', '99999999-9999-9999-9999-999999999999', 'aaaaaaaa-1111-2222-3333-aaaaaaaaaaaa');");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Note: Database initialization adjustments: {ex.Message}");
    }

    // Seed:Force=true wipes and reseeds on every start; false seeds only an empty database.
    var forceSeed = builder.Configuration.GetValue("Seed:Force", false);
    await RentMate.Infrastructure.Migrations.Data.DatabaseSeeder.SeedAsync(context, force: forceSeed);
    Console.WriteLine(">>> DATABASE READY! <<<");
}

// Health check endpoint
app.MapGet("/", async context =>
{
    await context.Response.WriteAsync("Server live!");
});

// Use custom exception middleware
app.UseMiddleware<ExceptionMiddlewares>();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger(); // Enable Swagger UI in development environment
    app.UseSwaggerUI();
}

app.UseCors("AllowAll");
app.UseAuthentication();    // Enable authentication middleware
app.UseAuthorization();     // Enable authorization middleware

app.MapControllers();       // Map controller routes
app.MapHub<ChatHub>("/hubs/chat");

app.Run();  // Run the application
