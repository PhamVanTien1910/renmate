using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Bookings;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Bookings
{
    public class BookingService : IBookingService
    {
        private const string DefaultLandlordName = "Chủ nhà RentMate";

        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public BookingService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<MyBookingItemDto>>> GetMyBookingsAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var periods = await _context.RoomRentalPeriods
                .AsNoTracking()
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Location)
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Owner)
                .Include(p => p.Room)
                    .ThenInclude(r => r.Images)
                .Where(p => p.UserId == userId)
                .OrderByDescending(p => p.StartDate)
                .ToListAsync();

            var periodIds = periods.Select(p => p.Id).ToList();
            var roomIds = periods.Select(p => p.RoomId).ToList();
            var feedbacks = await _context.Feedbacks
                .AsNoTracking()
                .Where(f => f.UserId == userId && (
                    (f.RentalPeriodId.HasValue && periodIds.Contains(f.RentalPeriodId.Value)) ||
                    roomIds.Contains(f.RoomId)
                ))
                .ToListAsync();

            var dtos = periods.Select(p =>
            {
                var fb = feedbacks.FirstOrDefault(f => f.RentalPeriodId == p.Id)
                      ?? feedbacks.FirstOrDefault(f => f.RoomId == p.RoomId);

                var hasReview = fb != null;
                var canReview = fb == null || fb.Status == ReviewStatusEnum.REJECTED;
                var location = p.Room?.Rental?.Location;

                return new MyBookingItemDto
                {
                    Id = p.Id,
                    RoomId = p.RoomId,
                    LandlordId = p.Room?.Rental?.OwnerId,
                    LandlordName = p.Room?.Rental?.Owner?.FullName ?? DefaultLandlordName,
                    RoomName = p.Room?.Title ?? p.Room?.RoomName ?? "Phòng trọ cao cấp",
                    RentalTitle = p.Room?.Rental?.Title ?? "Khu trọ",
                    Address = location.ToFullAddress(),
                    District = location?.District ?? "Hải Châu",
                    City = location?.City ?? TenantDtoMapper.DefaultCity,
                    StartDate = p.StartDate,
                    EndDate = p.EndDate,
                    ActualPrice = p.ActualPrice,
                    Deposit = p.Deposit,
                    Status = p.Status.ToString().ToLower(),
                    Images = p.Room?.PrimaryFirstImageUrls() ?? new List<string>(),
                    HasReview = hasReview,
                    UserRating = fb?.Rating,
                    FeedbackId = fb?.Id,
                    FeedbackStatus = fb?.Status.ToString(),
                    ModeratorNote = fb?.ModeratorNote,
                    CanReview = canReview,
                    CanReviewDisabled = false,
                    Roommates = new List<RoommateBriefDto>()
                };
            }).ToList();

            return ApiResponse<List<MyBookingItemDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<object>> GetLandlordPeerAsync(Guid rentalPeriodId)
        {
            var period = await _context.RoomRentalPeriods
                .AsNoTracking()
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Owner)
                .FirstOrDefaultAsync(p => p.Id == rentalPeriodId);

            var landlord = period?.Room?.Rental?.Owner;
            return ApiResponse<object>.Ok(new
            {
                landlordId = landlord?.Id,
                fullName = landlord?.FullName ?? DefaultLandlordName,
                phone = landlord?.Phone,
                avatarUrl = landlord?.AvatarUrl
            });
        }
    }
}
