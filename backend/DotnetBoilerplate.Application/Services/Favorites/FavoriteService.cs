using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications.Favorites;

namespace DotnetBoilerplate.Application.Services.Favorites
{
    public class FavoriteService : IFavoriteService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IFavoriteRoomRepository _favoriteRoomRepository;
        private readonly ICurrentUserService _currentUserService;

        public FavoriteService(IUnitOfWork unitOfWork, IFavoriteRoomRepository favoriteRoomRepository, ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _favoriteRoomRepository = favoriteRoomRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<FavoriteItemDto>>> GetMyFavoritesAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var favorites = await _favoriteRoomRepository.GetWithRoomAsync(new FavoriteRoomByUserSpecification(userId));

            var dtos = favorites.Select(f => new FavoriteItemDto
            {
                Id = f.RoomId,
                Title = f.Room?.Title ?? "",
                RoomName = f.Room?.RoomName,
                Price = f.Room?.Price ?? 0,
                Area = f.Room?.SizeM2,
                Address = f.Room?.Rental?.Location?.Address ?? "",
                Images = f.Room?.PrimaryFirstImageUrls() ?? new List<string>(),
                Location = f.Room?.Rental?.Location != null ? new LocationBriefDto
                {
                    District = f.Room.Rental.Location.District,
                    City = f.Room.Rental.Location.City
                } : null,
                Status = f.Room?.Status.ToString() ?? "AVAILABLE",
                Available = f.Room?.Status == RoomStatusEnum.AVAILABLE
            }).ToList();

            return ApiResponse<List<FavoriteItemDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<List<string>>> GetFavoriteIdsAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var favorites = await _favoriteRoomRepository.ToListAsync(new FavoriteRoomByUserSpecification(userId));
            return ApiResponse<List<string>>.Ok(favorites.Select(f => f.RoomId.ToString()).ToList());
        }

        public async Task<ApiResponse<object>> AddFavoriteAsync(Guid roomId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var exists = await _favoriteRoomRepository.ExistsAsync(new FavoriteRoomByUserAndRoomSpecification(userId, roomId));
            if (!exists)
            {
                await _favoriteRoomRepository.AddAsync(new FavoriteRoom
                {
                    UserId = userId,
                    RoomId = roomId,
                    CreatedAt = DateTime.UtcNow
                });
                await _unitOfWork.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new { roomId = roomId.ToString() });
        }

        public async Task<ApiResponse<object>> RemoveFavoriteAsync(Guid roomId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var item = await _favoriteRoomRepository.FristOrDefaultAsync(new FavoriteRoomByUserAndRoomSpecification(userId, roomId));
            if (item != null)
            {
                _favoriteRoomRepository.Delete(item);
                await _unitOfWork.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new { roomId = roomId.ToString() });
        }
    }
}
