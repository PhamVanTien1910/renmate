using System;

namespace DotnetBoilerplate.Application.Services.CurrentUser
{
    public interface ICurrentUserService
    {
        Guid UserId { get; }
        Guid? CurrentUserId { get; }
        string? UserEmail { get; }
        string? UserRole { get; }
    }
}
