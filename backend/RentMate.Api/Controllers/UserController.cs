using RentMate.Api.Params;
using RentMate.Application.Dtos;
using RentMate.Application.Services.AdminManagement;
using RentMate.Application.Services.Users;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace RentMate.Api.Controllers
{
    
    [ApiController]
    [Route("users")]
    [Route("api/users")]
    [Route("admin/users")]
    [Route("api/admin/users")]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly IAdminUserManagementService _adminUserManagementService;

        public UserController(IUserService userService, IAdminUserManagementService adminUserManagementService)
        {
            _userService = userService;
            _adminUserManagementService = adminUserManagementService;
        }

        // GET /admin/users (ADMIN) — filters as sent by admin-api.ts getUsers: page, limit, role, status, search
        [HttpGet]
        [Route("")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] PaginationParams paginationParams,
            [FromQuery] string? role = null,
            [FromQuery] string? status = null,
            [FromQuery] string? search = null,
            [FromQuery] string? createdFrom = null,
            [FromQuery] string? createdTo = null)
        {
            var result = await _adminUserManagementService.GetUsersAsync(
                paginationParams.GetPage(), paginationParams.GetLimit(), role, status, search, createdFrom, createdTo);
            return Ok(result);
        }

        [HttpPut]
        [Route("")]
        public async Task<IActionResult> UpdateUser([FromBody] UpdateUserDto updateUserDto)
        {
            var updatedUser = await _userService.UpdateUserByIdAsysc(updateUserDto);
            return Ok(updatedUser);
        }
    }
}
