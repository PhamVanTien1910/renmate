using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Favorites
{
    public interface IFavoriteService
    {
        Task<ApiResponse<List<FavoriteItemDto>>> GetMyFavoritesAsync();
        Task<ApiResponse<List<string>>> GetFavoriteIdsAsync();
        Task<ApiResponse<object>> AddFavoriteAsync(Guid roomId);
        Task<ApiResponse<object>> RemoveFavoriteAsync(Guid roomId);
    }
}
