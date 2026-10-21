using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Favorites;
using DotnetBoilerplate.Application.Services.Interactions;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("favorites")]
    [Route("api/favorites")]
    public class FavoritesController : ControllerBase
    {
        private readonly IFavoriteService _favoriteService;
        private readonly IRoomInteractionService _interactionService;

        public FavoritesController(IFavoriteService favoriteService, IRoomInteractionService interactionService)
        {
            _favoriteService = favoriteService;
            _interactionService = interactionService;
        }

        [HttpGet]
        public async Task<IActionResult> GetMyFavorites()
        {
            var result = await _favoriteService.GetMyFavoritesAsync();
            return Ok(result);
        }

        [HttpGet("ids")]
        public async Task<IActionResult> GetFavoriteIds()
        {
            var result = await _favoriteService.GetFavoriteIdsAsync();
            return Ok(result);
        }

        [HttpPost("{roomId:guid}")]
        public async Task<IActionResult> AddFavorite(Guid roomId)
        {
            var result = await _favoriteService.AddFavoriteAsync(roomId);
            return Ok(result);
        }

        [HttpDelete("{roomId:guid}")]
        public async Task<IActionResult> RemoveFavorite(Guid roomId)
        {
            var result = await _favoriteService.RemoveFavoriteAsync(roomId);
            return Ok(result);
        }

        [HttpPost("/interactions")]
        [HttpPost("/api/interactions")]
        public async Task<IActionResult> RecordInteraction([FromBody] InteractionDto dto)
        {
            var result = await _interactionService.RecordInteractionAsync(dto);
            return Ok(result);
        }
    }
}
