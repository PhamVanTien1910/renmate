using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Rooms;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Rooms
{
    public class RoomQueryService : IRoomQueryService
    {
        private readonly DataContext _context;

        public RoomQueryService(DataContext context)
        {
            _context = context;
        }

        public async Task<ApiResponse<List<PublicRoomItemDto>>> GetRoomsAsync(RoomFilterDto filter)
        {
            var query = _context.Rooms
                .AsNoTracking()
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .Where(r => r.Status == RoomStatusEnum.AVAILABLE);

            if (RoomTypeParser.TryParse(filter.RoomType, out var roomType))
            {
                query = query.Where(r => r.RoomType == roomType);
            }

            if (filter.MinPrice.HasValue)
            {
                query = query.Where(r => r.Price >= filter.MinPrice.Value);
            }

            if (filter.MaxPrice.HasValue)
            {
                query = query.Where(r => r.Price <= filter.MaxPrice.Value);
            }

            if (!string.IsNullOrWhiteSpace(filter.District))
            {
                query = query.Where(r => r.Rental.Location.District.ToLower().Contains(filter.District.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.City))
            {
                query = query.Where(r => r.Rental.Location.City.ToLower().Contains(filter.City.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var s = filter.Search.ToLower();
                query = query.Where(r => r.Title.ToLower().Contains(s)
                                      || r.RoomName.ToLower().Contains(s)
                                      || (r.Description != null && r.Description.ToLower().Contains(s))
                                      || r.Rental.Location.Address.ToLower().Contains(s));
            }

            query = filter.Sort?.ToLower() switch
            {
                "price_asc" => query.OrderBy(r => r.Price),
                "price_desc" => query.OrderByDescending(r => r.Price),
                "recommended" => query.OrderByDescending(r => r.SearchCount).ThenByDescending(r => r.CreatedAt),
                _ => query.OrderByDescending(r => r.CreatedAt)
            };

            var (rooms, meta) = await query.ToPageAsync(filter.Page, filter.Limit);
            var dtos = rooms.Select(r => r.ToPublicRoomItemDto()).ToList();

            return ApiResponse<List<PublicRoomItemDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<RoomDetailDto>> GetRoomByIdAsync(Guid roomId)
        {
            var room = await _context.Rooms
                .AsNoTracking()
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Owner)
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .FirstOrDefaultAsync(r => r.Id == roomId);

            if (room == null)
            {
                return ApiResponse<RoomDetailDto>.Fail("Không tìm thấy thông tin phòng trọ");
            }

            return ApiResponse<RoomDetailDto>.Ok(room.ToRoomDetailDto());
        }
    }
}
