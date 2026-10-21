using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications.Lifestyles;
using DotnetBoilerplate.Domain.Specifications.RentalPeriods;
using DotnetBoilerplate.Domain.Specifications.Roommates;
using DotnetBoilerplate.Domain.Specifications.Users;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    public class RoommateService : IRoommateService
    {
        private const int PeopleYouMayKnowLimit = 6;
        private const string DefaultOccupation = "Sinh viên / Người đi làm";

        private readonly IUnitOfWork _unitOfWork;
        private readonly IUserRepository _userRepository;
        private readonly ILifestyleProfileRepository _lifestyleProfileRepository;
        private readonly IRoommateMatchRepository _matchRepository;
        private readonly IRoomRepository _roomRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly INotificationRepository _notificationRepository;
        private readonly ICurrentUserService _currentUserService;
        private readonly ICompatibilityCalculator _compatibilityCalculator;

        public RoommateService(
            IUnitOfWork unitOfWork,
            IUserRepository userRepository,
            ILifestyleProfileRepository lifestyleProfileRepository,
            IRoommateMatchRepository matchRepository,
            IRoomRepository roomRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            INotificationRepository notificationRepository,
            ICurrentUserService currentUserService,
            ICompatibilityCalculator compatibilityCalculator)
        {
            _unitOfWork = unitOfWork;
            _userRepository = userRepository;
            _lifestyleProfileRepository = lifestyleProfileRepository;
            _matchRepository = matchRepository;
            _roomRepository = roomRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _notificationRepository = notificationRepository;
            _currentUserService = currentUserService;
            _compatibilityCalculator = compatibilityCalculator;
        }

        public async Task<ApiResponse<List<RoommateSuggestionDto>>> GetRoommateSuggestionsAsync(int limit)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var otherUsers = await _userRepository.GetWithLifestyleAsync(
                new UserNotIdSpecification(userId)
                    .And(new UserRoleIdSpecification(UserRoleEnum.TENANT))
                    .And(new UserStatusSpecification(UserStatusEnum.ACTIVE)),
                Math.Max(1, limit));
            var currentProfile = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(userId));

            var suggestions = otherUsers
                .Select(u => ToSuggestionDto(
                    u,
                    _compatibilityCalculator.Calculate(currentProfile, u.LifestyleProfile),
                    _compatibilityCalculator.GetHighlights(currentProfile, u.LifestyleProfile),
                    includeDealBreakers: false))
                .OrderByDescending(s => s.CompatibilityScore)
                .ToList();

            return ApiResponse<List<RoommateSuggestionDto>>.Ok(suggestions);
        }

        public Task<ApiResponse<List<RoommateSuggestionDto>>> GetPeopleYouMayKnowAsync()
        {
            return GetRoommateSuggestionsAsync(PeopleYouMayKnowLimit);
        }

        public async Task<ApiResponse<RoommateSuggestionDto>> GetRoommateProfileAsync(Guid userId)
        {
            var currentUserId = _currentUserService.GetEffectiveUserId();

            var user = userId != Guid.Empty
                ? await _userRepository.GetFirstWithProfileAsync(new UserIdSpecification(userId))
                : null;

            // Fallback so the profile page always has something to render in demo mode
            user ??= await _userRepository.GetFirstWithProfileAsync(new UserNotIdSpecification(currentUserId))
                  ?? await _userRepository.GetFirstWithProfileAsync();

            if (user == null)
            {
                return ApiResponse<RoommateSuggestionDto>.Fail("Không tìm thấy hồ sơ người dùng");
            }

            var myProfile = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(currentUserId));
            var dto = ToSuggestionDto(
                user,
                _compatibilityCalculator.Calculate(myProfile, user.LifestyleProfile),
                new List<string> { "Phong cách sống hài hòa", "Thông tin rõ ràng minh bạch" },
                includeDealBreakers: true);

            return ApiResponse<RoommateSuggestionDto>.Ok(dto);
        }

        public async Task<ApiResponse<List<RoommateMatchDto>>> GetRoommateMatchesAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var matches = await _matchRepository.GetWithUsersAsync(new RoommateMatchInvolvingUserSpecification(userId));

            var dtos = matches.Select(m =>
            {
                var isIncoming = m.TargetId == userId;
                var other = isIncoming ? m.Requester : m.Target;

                return new RoommateMatchDto
                {
                    Id = m.Id,
                    RequesterId = m.RequesterId,
                    TargetId = m.TargetId,
                    CompatibilityScore = m.CompatibilityScore ?? 80m,
                    Status = m.Status.ToString(),
                    CreatedAt = m.CreatedAt,
                    IsIncoming = isIncoming,
                    OtherUser = new RoommateBriefDto
                    {
                        Id = other.Id,
                        FullName = other.FullName,
                        AvatarUrl = other.AvatarUrl,
                        Gender = other.Gender,
                        BirthYear = other.BirthYear,
                        Phone = other.Phone,
                        Email = other.Email
                    }
                };
            }).ToList();

            return ApiResponse<List<RoommateMatchDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<object>> SendRoommateRequestAsync(Guid targetId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            if (targetId == Guid.Empty)
            {
                targetId = await ResolveFallbackTargetAsync(userId);
            }

            var existing = await _matchRepository.FristOrDefaultAsync(new RoommateMatchBetweenUsersSpecification(userId, targetId));
            if (existing != null)
            {
                return ApiResponse<object>.Ok(new { matchId = existing.Id, status = existing.Status.ToString() }, "Yêu cầu đã tồn tại");
            }

            var match = NewPendingMatch(userId, targetId, 85.0m);
            await _matchRepository.AddAsync(match);

            var sender = await _userRepository.GetByIdAsync(userId);
            await _notificationRepository.AddAsync(NotificationFactory.Create(
                targetId,
                "Lời mời ghép phòng mới",
                $"{sender?.FullName ?? "Một người dùng"} vừa gửi lời mời kết nối ở ghép với bạn.",
                "ROOMMATE_REQUEST",
                "ROOMMATE_MATCH",
                match.Id));

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { matchId = match.Id, status = "PENDING" }, "Gửi lời mời ghép phòng thành công");
        }

        public async Task<ApiResponse<object>> UpdateRoommateMatchStatusAsync(Guid matchId, string status)
        {
            var match = await _matchRepository.GetByIdAsync(matchId);
            if (match == null)
            {
                return ApiResponse<object>.Fail("Không tìm thấy yêu cầu ghép phòng");
            }

            if (!Enum.TryParse<MatchStatusEnum>(status, true, out var matchStatus))
            {
                return ApiResponse<object>.Fail("Trạng thái không hợp lệ");
            }

            match.Status = matchStatus;
            match.UpdatedAt = DateTime.UtcNow;
            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { matchId = match.Id, status = match.Status.ToString() }, "Cập nhật trạng thái thành công");
        }

        public async Task<ApiResponse<List<ActiveRoomItemDto>>> GetMyActiveRoomsAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var activePeriods = await _rentalPeriodRepository.GetWithRoomDetailsAsync(
                new RentalPeriodByUserSpecification(userId).And(new RentalPeriodActiveSpecification()));

            if (activePeriods.Count == 0)
            {
                // Fallback to any rooms so the user can always test inviting a roommate
                var fallbackRooms = await _roomRepository.GetWithLocationAndImagesAsync(3);

                var fallbackList = fallbackRooms.Select(r => ToActiveRoomItemDto(
                    r,
                    rentalPeriodId: Guid.NewGuid(),
                    price: r.Price,
                    startDate: DateTime.UtcNow.AddMonths(-1),
                    endDate: DateTime.UtcNow.AddMonths(5),
                    defaultPropertyName: "Khu trọ cao cấp")).ToList();

                return ApiResponse<List<ActiveRoomItemDto>>.Ok(fallbackList);
            }

            var rooms = activePeriods
                .Where(p => p.Room != null)
                .Select(p => ToActiveRoomItemDto(p.Room, p.Id, p.ActualPrice, p.StartDate, p.EndDate, "Khu trọ"))
                .ToList();

            return ApiResponse<List<ActiveRoomItemDto>>.Ok(rooms);
        }

        public async Task<ApiResponse<object>> InviteRoommateAsync(Guid targetUserId, string? roomIdStr)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var sender = await _userRepository.GetByIdAsync(userId);

            if (targetUserId == Guid.Empty)
            {
                targetUserId = await ResolveFallbackTargetAsync(userId);
            }

            var roomId = Guid.TryParse(roomIdStr, out var parsedRoomId) && parsedRoomId != Guid.Empty
                ? parsedRoomId
                : await ResolveFallbackRoomIdAsync(userId);

            var room = await _roomRepository.GetByIdAsync(roomId);

            await _notificationRepository.AddAsync(NotificationFactory.Create(
                targetUserId,
                "Lời mời vào ở cùng phòng",
                $"{sender?.FullName ?? "Bạn của bạn"} vừa mời bạn ở ghép tại phòng: {room?.Title ?? "Phòng trọ"}.",
                "ROOM_INVITATION",
                "ROOM",
                roomId));

            // Also create or reset the RoommateMatch so its status becomes PENDING
            var match = await _matchRepository.FristOrDefaultAsync(new RoommateMatchBetweenUsersSpecification(userId, targetUserId));
            if (match == null)
            {
                match = NewPendingMatch(userId, targetUserId, 90.0m);
                await _matchRepository.AddAsync(match);
            }
            else
            {
                match.Status = MatchStatusEnum.PENDING;
                match.UpdatedAt = DateTime.UtcNow;
                _matchRepository.Update(match);
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { invited = true, roomId = roomId, matchId = match.Id }, "Đã gửi lời mời ở ghép thành công");
        }

        private async Task<Guid> ResolveFallbackTargetAsync(Guid userId)
        {
            var other = await _userRepository.FristOrDefaultAsync(new UserNotIdSpecification(userId));
            return other?.Id ?? Guid.NewGuid();
        }

        // User's latest rented room, or the first room in the database
        private async Task<Guid> ResolveFallbackRoomIdAsync(Guid userId)
        {
            var latestPeriod = await _rentalPeriodRepository.FristOrDefaultAsync(
                new RentalPeriodByUserSpecification(userId),
                orderBy: q => q.OrderByDescending(p => p.StartDate));

            if (latestPeriod != null)
            {
                return latestPeriod.RoomId;
            }

            var firstRoom = await _roomRepository.FristOrDefaultAsync();
            return firstRoom?.Id ?? Guid.NewGuid();
        }

        private static RoommateMatch NewPendingMatch(Guid requesterId, Guid targetId, decimal compatibilityScore)
        {
            return new RoommateMatch
            {
                Id = Guid.NewGuid(),
                RequesterId = requesterId,
                TargetId = targetId,
                Status = MatchStatusEnum.PENDING,
                CompatibilityScore = compatibilityScore,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
        }

        private static RoommateSuggestionDto ToSuggestionDto(User u, decimal score, List<string> highlights, bool includeDealBreakers)
        {
            var lifestyle = u.LifestyleProfile;
            return new RoommateSuggestionDto
            {
                Id = u.Id,
                FullName = u.FullName,
                AvatarUrl = u.AvatarUrl,
                Gender = u.Gender,
                Age = u.BirthYear.HasValue ? DateTime.UtcNow.Year - u.BirthYear.Value : null,
                Occupation = lifestyle?.OccupationType ?? DefaultOccupation,
                CompatibilityScore = score,
                MatchHighlights = highlights,
                Lifestyle = lifestyle != null ? new LifestyleProfileDto
                {
                    Smoking = lifestyle.Smoking,
                    Drinking = lifestyle.Drinking,
                    Pets_allowed = lifestyle.PetsAllowed,
                    Sleep_schedule = lifestyle.SleepSchedule,
                    Cleanliness = lifestyle.Cleanliness,
                    Occupation_type = lifestyle.OccupationType,
                    Deal_breakers = includeDealBreakers ? lifestyle.DealBreakers : null
                } : null
            };
        }

        private static ActiveRoomItemDto ToActiveRoomItemDto(Room room, Guid rentalPeriodId, decimal price, DateTime startDate, DateTime? endDate, string defaultPropertyName)
        {
            var images = room.PrimaryFirstImageUrls();
            return new ActiveRoomItemDto
            {
                RoomId = room.Id,
                RentalPeriodId = rentalPeriodId,
                RoomName = room.Title,
                PropertyName = room.Rental?.Title ?? defaultPropertyName,
                Price = price,
                Address = (room.Rental?.Location).ToFullAddress(),
                Image = images.FirstOrDefault() ?? "",
                Images = images,
                StartDate = startDate,
                EndDate = endDate
            };
        }
    }
}
