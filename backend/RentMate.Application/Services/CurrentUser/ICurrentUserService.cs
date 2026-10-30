using System;

namespace RentMate.Application.Services.CurrentUser
{
    public interface ICurrentUserService
    {
        Guid UserId { get; }
        Guid? CurrentUserId { get; }
        string? UserEmail { get; }
        string? UserRole { get; }
    }
}
