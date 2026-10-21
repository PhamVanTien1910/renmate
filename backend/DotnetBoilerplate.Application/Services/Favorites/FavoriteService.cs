using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Favorites;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Favorites
{
    public class FavoriteService : IFavoriteService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public FavoriteService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<FavoriteItemDto>>> GetMyFavoritesAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var favorites = await _context.FavoriteRooms
                .AsNoTracking()
                .Include(f => f.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Location)
                .Include(f => f.Room)
                    .ThenInclude(r => r.Images)
                .Where(f => f.UserId == userId)
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();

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
            var ids = await _context.FavoriteRooms
                .AsNoTracking()
                .Where(f => f.UserId == userId)
                .Select(f => f.RoomId.ToString())
                .ToListAsync();

            return ApiResponse<List<string>>.Ok(ids);
        }

        public async Task<ApiResponse<object>> AddFavoriteAsync(Guid roomId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var exists = await _context.FavoriteRooms.AnyAsync(f => f.UserId == userId && f.RoomId == roomId);
            if (!exists)
            {
                await _context.FavoriteRooms.AddAsync(new FavoriteRoom
                {
                    UserId = userId,
                    RoomId = roomId,
                    CreatedAt = DateTime.UtcNow
                });
                await _context.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new { roomId = roomId.ToString() });
        }

        public async Task<ApiResponse<object>> RemoveFavoriteAsync(Guid roomId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var item = await _context.FavoriteRooms.FirstOrDefaultAsync(f => f.UserId == userId && f.RoomId == roomId);
            if (item != null)
            {
                _context.FavoriteRooms.Remove(item);
                await _context.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new { roomId = roomId.ToString() });
        }
    }
}
