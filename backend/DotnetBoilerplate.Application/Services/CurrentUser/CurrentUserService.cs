using DotnetBoilerplate.Application.Exceptions;
using Microsoft.AspNetCore.Http;
using System.Security.Claims;

namespace DotnetBoilerplate.Application.Services.CurrentUser
{
    public class CurrentUserService : ICurrentUserService
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public CurrentUserService(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        public Guid? CurrentUserId
        {
            get
            {
                var user = _httpContextAccessor.HttpContext?.User;
                var claim = user?.FindFirst("user_id")?.Value
                         ?? user?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                         ?? user?.FindFirst("sub")?.Value
                         ?? user?.FindFirst("id")?.Value;

                if (!string.IsNullOrEmpty(claim) && Guid.TryParse(claim, out var guid))
                    return guid;

                // Support dev testing header: X-User-Id
                var headerVal = _httpContextAccessor.HttpContext?.Request.Headers["X-User-Id"].FirstOrDefault();
                if (!string.IsNullOrEmpty(headerVal) && Guid.TryParse(headerVal, out var hGuid))
                    return hGuid;

                return null;
            }
        }

        public Guid UserId => CurrentUserId
            ?? throw new CustomExceptions(StatusCodes.Status401Unauthorized, Domain.Enums.ErrorCodeEnums.NotLogedIn, "User must log in to access this resource");

        public string? UserEmail => _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Email)?.Value
            ?? _httpContextAccessor.HttpContext?.User?.FindFirst("email")?.Value;

        public string? UserRole => _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Role)?.Value
            ?? _httpContextAccessor.HttpContext?.User?.FindFirst("role")?.Value;
    }
}
