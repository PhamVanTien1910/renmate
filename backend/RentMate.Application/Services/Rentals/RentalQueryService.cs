using RentMate.Domain.Enums;
using RentMate.Application.Dtos;
using RentMate.Application.Mapper;
using RentMate.Application.Repositories;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;
using RentMate.Domain.Specifications.Rentals;

namespace RentMate.Application.Services.Rentals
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

        public async Task<ApiResponse<object>> GetLandlordProfileAsync(Guid userId)
        {
            var user = await _userRepository.GetByIdAsync(userId);
            if (user == null)
            {
                return ApiResponse<object>.Fail("Không tìm thấy người dùng");
            }

            var rentals = await _rentalRepository.GetByOwnerAsync(userId);
            var allRooms = rentals.SelectMany(r => r.Rooms).ToList();
            var allFeedbacks = allRooms.SelectMany(rm => rm.Feedbacks ?? Enumerable.Empty<Feedback>())
                .OrderByDescending(f => f.CreatedAt)
                .ToList();

            var totalReviews = allFeedbacks.Count;
            var avgRating = totalReviews > 0 ? Math.Round(allFeedbacks.Average(f => (double)f.Rating), 1) : 5.0;
            var totalRooms = allRooms.Count;
            var availableRooms = allRooms.Count(rm => rm.Status == RoomStatusEnum.AVAILABLE);

            var profile = new
            {
                user = new
                {
                    id = user.Id,
                    fullName = user.FullName,
                    avatarUrl = user.AvatarUrl,
                    phone = user.Phone,
                    createdAt = user.CreatedAt.ToString("o")
                },
                stats = new
                {
                    totalRentals = rentals.Count,
                    activeRentals = rentals.Count(r => r.Status == RentalStatusEnum.AVAILABLE),
                    totalRooms = totalRooms,
                    availableRooms = availableRooms,
                    totalReviews = totalReviews,
                    avgRating = avgRating
                },
                rentals = rentals.Select(r => new
                {
                    id = r.Id,
                    title = r.Title,
                    description = r.Description,
                    status = r.Status.ToString(),
                    createdAt = r.CreatedAt.ToString("o"),
                    location = r.Location != null ? new
                    {
                        address = r.Location.Address,
                        district = r.Location.District,
                        city = r.Location.City
                    } : null,
                    images = r.Images.OrderBy(img => img.DisplayOrder).Select(img => img.ImageUrl).ToList(),
                    roomCount = r.Rooms.Count
                }).ToList(),
                rooms = allRooms.Select(rm => new
                {
                    id = rm.Id,
                    rentalId = rm.RentalId,
                    rentalTitle = rm.Rental?.Title ?? "",
                    roomName = rm.RoomName,
                    description = rm.Description,
                    roomType = rm.RoomType.ToString(),
                    price = (double)rm.Price,
                    sizeM2 = rm.SizeM2.HasValue ? (double?)rm.SizeM2.Value : null,
                    maxPeople = (int?)rm.MaxOccupants,
                    status = rm.Status.ToString(),
                    createdAt = rm.CreatedAt.ToString("o"),
                    location = rm.Rental?.Location != null ? new
                    {
                        address = rm.Rental.Location.Address,
                        district = rm.Rental.Location.District,
                        city = rm.Rental.Location.City
                    } : null,
                    images = rm.Images.Select(img => img.ImageUrl).ToList(),
                    amenities = rm.Amenities.Select(ra => ra.Amenity.Name).ToList()
                }).ToList(),
                reviews = allFeedbacks.Select(f => new
                {
                    id = f.Id,
                    rating = (double?)f.Rating,
                    comment = f.Comment,
                    createdAt = f.CreatedAt.ToString("o"),
                    reviewer = f.User != null ? new
                    {
                        id = f.User.Id,
                        fullName = f.User.FullName,
                        avatarUrl = f.User.AvatarUrl
                    } : null
                }).ToList()
            };

            return ApiResponse<object>.Ok(profile);
        }

        private static Specification<Rental> BuildSpecification(RentalFilterDto filter)
        {
            Specification<Rental> spec = new RentalAvailableSpecification();

            var normalizedDistrict = LocationTextNormalizer.StripAdminPrefix(filter.District);
            var normalizedCity = LocationTextNormalizer.StripAdminPrefix(filter.City);

            if (!string.IsNullOrWhiteSpace(normalizedDistrict))
                spec = spec.And(new RentalDistrictSpecification(normalizedDistrict));
            if (!string.IsNullOrWhiteSpace(normalizedCity))
                spec = spec.And(new RentalCitySpecification(normalizedCity));
            if (!string.IsNullOrWhiteSpace(filter.Search))
                spec = spec.And(new RentalKeywordSpecification(filter.Search));

            return spec;
        }
    }
}
