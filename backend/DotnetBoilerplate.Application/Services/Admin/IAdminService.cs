using DotnetBoilerplate.Application.Dtos;
using System;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Application.Services.Admin
{
    public interface IAdminService
    {
        Task DeleteUserByIdAsync(Guid id);
        Task<UserDto> UpdateUserByIdAsync(Guid id, AdminUpdateUserDto updateUserDto);
    }
}
