using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Rooms;

namespace DotnetBoilerplate.Application.Services.Rooms
{
    public class RoomQueryService : IRoomQueryService
    {
        private readonly IRoomRepository _roomRepository;

        public RoomQueryService(IRoomRepository roomRepository)
        {
            _roomRepository = roomRepository;
        }

        public async Task<ApiResponse<List<PublicRoomItemDto>>> GetRoomsAsync(RoomFilterDto filter)
        {
            var (page, limit) = PaginationUtil.Normalize(filter.Page, filter.Limit);
            var result = await _roomRepository.GetPagedWithDetailsAsync(BuildSpecification(filter), BuildOrder(filter.Sort), page, limit);
            var dtos = result.Data!.Select(r => r.ToPublicRoomItemDto()).ToList();

            return ApiResponse<List<PublicRoomItemDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, result.Total));
        }

        public async Task<ApiResponse<RoomDetailDto>> GetRoomByIdAsync(Guid roomId)
        {
            var room = await _roomRepository.GetDetailAsync(roomId);
            if (room == null)
            {
                return ApiResponse<RoomDetailDto>.Fail("Không tìm thấy thông tin phòng trọ");
            }

            return ApiResponse<RoomDetailDto>.Ok(room.ToRoomDetailDto());
        }

        private static Specification<Room> BuildSpecification(RoomFilterDto filter)
        {
            Specification<Room> spec = new RoomAvailableSpecification();

            if (RoomTypeParser.TryParse(filter.RoomType, out var roomType))
                spec = spec.And(new RoomTypeSpecification(roomType));
            if (filter.MinPrice.HasValue)
                spec = spec.And(new RoomMinPriceSpecification(filter.MinPrice.Value));
            if (filter.MaxPrice.HasValue)
                spec = spec.And(new RoomMaxPriceSpecification(filter.MaxPrice.Value));
            if (!string.IsNullOrWhiteSpace(filter.District))
                spec = spec.And(new RoomDistrictSpecification(filter.District));
            if (!string.IsNullOrWhiteSpace(filter.City))
                spec = spec.And(new RoomCitySpecification(filter.City));
            if (!string.IsNullOrWhiteSpace(filter.Keyword))
                spec = spec.And(new RoomKeywordSpecification(filter.Keyword));

            return spec;
        }

        private static Func<IQueryable<Room>, IOrderedQueryable<Room>> BuildOrder(string? sort)
        {
            return sort?.ToLower() switch
            {
                "price_asc" => q => q.OrderBy(r => r.Price),
                "price_desc" => q => q.OrderByDescending(r => r.Price),
                "recommended" => q => q.OrderByDescending(r => r.SearchCount).ThenByDescending(r => r.CreatedAt),
                _ => q => q.OrderByDescending(r => r.CreatedAt)
            };
        }
    }
}
