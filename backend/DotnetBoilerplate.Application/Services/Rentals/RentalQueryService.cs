using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Rentals;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Rentals
{
    public class RentalQueryService : IRentalQueryService
    {
        private readonly DataContext _context;

        public RentalQueryService(DataContext context)
        {
            _context = context;
        }

        public async Task<ApiResponse<List<PublicRentalDto>>> GetRentalsAsync(RentalFilterDto filter)
        {
            var query = _context.Rentals
                .AsNoTracking()
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Images)
                .Include(r => r.Owner)
                .Where(r => r.Status == RentalStatusEnum.AVAILABLE);

            if (!string.IsNullOrWhiteSpace(filter.District))
            {
                query = query.Where(r => r.Location.District.ToLower().Contains(filter.District.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.City))
            {
                query = query.Where(r => r.Location.City.ToLower().Contains(filter.City.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var s = filter.Search.ToLower();
                query = query.Where(r => r.Title.ToLower().Contains(s) || r.Location.Address.ToLower().Contains(s));
            }

            // Only "newest" is supported for now
            query = query.OrderByDescending(r => r.CreatedAt);

            var (rentals, meta) = await query.ToPageAsync(filter.Page, filter.Limit);
            var dtos = rentals.Select(r => r.ToPublicRentalDto()).ToList();

            return ApiResponse<List<PublicRentalDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<PublicRentalDto>> GetRentalByIdAsync(Guid rentalId)
        {
            var rental = await _context.Rentals
                .AsNoTracking()
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Amenities)
                        .ThenInclude(ra => ra.Amenity)
                .Include(r => r.Owner)
                .FirstOrDefaultAsync(r => r.Id == rentalId);

            if (rental == null)
            {
                return ApiResponse<PublicRentalDto>.Fail("Không tìm thấy khu trọ");
            }

            return ApiResponse<PublicRentalDto>.Ok(rental.ToPublicRentalDto());
        }

        public async Task<ApiResponse<LandlordBriefDto>> GetLandlordProfileAsync(Guid userId)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null)
            {
                return ApiResponse<LandlordBriefDto>.Fail("Không tìm thấy người dùng");
            }

            return ApiResponse<LandlordBriefDto>.Ok(user.ToLandlordBriefDto());
        }
    }
}
