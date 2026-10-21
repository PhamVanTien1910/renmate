using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Rentals;

namespace DotnetBoilerplate.Application.Services.Rentals
{
    public class RentalQueryService : IRentalQueryService
    {
        private readonly IRentalRepository _rentalRepository;
        private readonly IUserRepository _userRepository;

        public RentalQueryService(IRentalRepository rentalRepository, IUserRepository userRepository)
        {
            _rentalRepository = rentalRepository;
            _userRepository = userRepository;
        }

        public async Task<ApiResponse<List<PublicRentalDto>>> GetRentalsAsync(RentalFilterDto filter)
        {
            var (page, limit) = PaginationUtil.Normalize(filter.Page, filter.Limit);

            // Only "newest" sorting is supported for now
            var result = await _rentalRepository.GetPagedWithDetailsAsync(BuildSpecification(filter), page, limit);
            var dtos = result.Data!.Select(r => r.ToPublicRentalDto()).ToList();

            return ApiResponse<List<PublicRentalDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, result.Total));
        }

        public async Task<ApiResponse<PublicRentalDto>> GetRentalByIdAsync(Guid rentalId)
        {
            var rental = await _rentalRepository.GetPublicDetailAsync(rentalId);
            if (rental == null)
            {
                return ApiResponse<PublicRentalDto>.Fail("Không tìm thấy khu trọ");
            }

            return ApiResponse<PublicRentalDto>.Ok(rental.ToPublicRentalDto());
        }

        public async Task<ApiResponse<LandlordBriefDto>> GetLandlordProfileAsync(Guid userId)
        {
            var user = await _userRepository.GetByIdAsync(userId);
            if (user == null)
            {
                return ApiResponse<LandlordBriefDto>.Fail("Không tìm thấy người dùng");
            }

            return ApiResponse<LandlordBriefDto>.Ok(user.ToLandlordBriefDto());
        }

        private static Specification<Rental> BuildSpecification(RentalFilterDto filter)
        {
            Specification<Rental> spec = new RentalAvailableSpecification();

            if (!string.IsNullOrWhiteSpace(filter.District))
                spec = spec.And(new RentalDistrictSpecification(filter.District));
            if (!string.IsNullOrWhiteSpace(filter.City))
                spec = spec.And(new RentalCitySpecification(filter.City));
            if (!string.IsNullOrWhiteSpace(filter.Search))
                spec = spec.And(new RentalKeywordSpecification(filter.Search));

            return spec;
        }
    }
}
