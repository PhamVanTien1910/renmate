using DotnetBoilerplate.Api.Params;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Users;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    
    [ApiController]
    [Route("users")]
    [Route("api/users")]
    [Route("admin/users")]
    [Route("api/admin/users")]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;

        public UserController(IUserService userService) 
        { 
            _userService = userService;
        }

        [HttpGet]
        [Route("")]
        public async Task<IActionResult> GetUsers([FromQuery] PaginationParams paginationParams)
        {
            var page = paginationParams.GetPage();
            var limit = paginationParams.GetLimit();
            var users = await _userService.getPaginationUserAsync(page, limit);
            var totalPages = (int)Math.Ceiling((double)users.Total / limit);
            if (totalPages == 0) totalPages = 1;

            return Ok(new
            {
                success = true,
                data = users.Data,
                pagination = new
                {
                    page = page,
                    limit = limit,
                    total = users.Total,
                    totalPages = totalPages
                }
            });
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
