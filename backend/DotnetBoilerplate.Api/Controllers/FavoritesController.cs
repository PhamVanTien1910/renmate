using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Tenant;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("favorites")]
    [Route("api/favorites")]
    public class FavoritesController : ControllerBase
    {
        private readonly ITenantService _tenantService;

        public FavoritesController(ITenantService tenantService)
        {
            _tenantService = tenantService;
        }

        [HttpGet]
        public async Task<IActionResult> GetMyFavorites()
        {
            var result = await _tenantService.GetMyFavoritesAsync();
            return Ok(result);
        }

        [HttpGet("ids")]
        public async Task<IActionResult> GetFavoriteIds()
        {
            var result = await _tenantService.GetFavoriteIdsAsync();
            return Ok(result);
        }

        [HttpPost("{roomId:guid}")]
        public async Task<IActionResult> AddFavorite(Guid roomId)
        {
            var result = await _tenantService.AddFavoriteAsync(roomId);
            return Ok(result);
        }

        [HttpDelete("{roomId:guid}")]
        public async Task<IActionResult> RemoveFavorite(Guid roomId)
        {
            var result = await _tenantService.RemoveFavoriteAsync(roomId);
            return Ok(result);
        }

        [HttpPost("/interactions")]
        [HttpPost("/api/interactions")]
        public async Task<IActionResult> RecordInteraction([FromBody] InteractionDto dto)
        {
            var result = await _tenantService.RecordInteractionAsync(dto);
            return Ok(result);
        }
    }
}
