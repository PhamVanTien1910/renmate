using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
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
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    public class RoommateService : IRoommateService
    {
        private const string DefaultOccupation = "Sinh viên / Người đi làm";

        private readonly IUnitOfWork _unitOfWork;
        private readonly IUserRepository _userRepository;
        private readonly ILifestyleProfileRepository _lifestyleProfileRepository;
        private readonly IRoommateMatchRepository _matchRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly INotificationRepository _notificationRepository;
        private readonly ICurrentUserService _currentUserService;
        private readonly ICompatibilityCalculator _compatibilityCalculator;

        public RoommateService(
            IUnitOfWork unitOfWork,
            IUserRepository userRepository,
            ILifestyleProfileRepository lifestyleProfileRepository,
            IRoommateMatchRepository matchRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            INotificationRepository notificationRepository,
            ICurrentUserService currentUserService,
            ICompatibilityCalculator compatibilityCalculator)
        {
            _unitOfWork = unitOfWork;
            _userRepository = userRepository;
            _lifestyleProfileRepository = lifestyleProfileRepository;
            _matchRepository = matchRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _notificationRepository = notificationRepository;
            _currentUserService = currentUserService;
            _compatibilityCalculator = compatibilityCalculator;
        }

        public async Task<ApiResponse<RoommateSuggestionDto>> GetRoommateProfileAsync(Guid userId)
        {
            var currentUserId = _currentUserService.UserId;

            var user = userId != Guid.Empty
                ? await _userRepository.GetFirstWithProfileAsync(new UserIdSpecification(userId))
                : null;

            if (user == null)
            {
                return ApiResponse<RoommateSuggestionDto>.Fail("Không tìm thấy hồ sơ người dùng");
            }

            var myProfile = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(currentUserId));
            var dto = ToSuggestionDto(
                user,
                _compatibilityCalculator.Calculate(myProfile, user.LifestyleProfile),
                _compatibilityCalculator.GetHighlights(myProfile, user.LifestyleProfile),
                includeDealBreakers: true);

            return ApiResponse<RoommateSuggestionDto>.Ok(dto);
        }

        public async Task<ApiResponse<List<RoommateMatchDto>>> GetRoommateMatchesAsync()
        {
            var userId = _currentUserService.UserId;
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
            var userId = _currentUserService.UserId;
            var target = await GetRequestTargetAsync(userId, targetId);

            var match = await _matchRepository.FristOrDefaultAsync(new RoommateMatchBetweenUsersSpecification(userId, target.Id));
            if (match != null && match.Status != MatchStatusEnum.REJECTED)
            {
                if (match.Status == MatchStatusEnum.BLOCKED)
                {
                    throw BadRequest("Không thể gửi lời mời cho người dùng này");
                }
                return ApiResponse<object>.Ok(new { matchId = match.Id, status = match.Status.ToString() }, "Yêu cầu đã tồn tại");
            }

            var score = await ScoreAgainstAsync(userId, target);
            if (match == null)
            {
                match = NewPendingMatch(userId, target.Id, score);
                await _matchRepository.AddAsync(match);
            }
            else
            {
                // A rejected request can be sent again, by either side
                ResetToPending(match, userId, target.Id, score);
                _matchRepository.Update(match);
            }

            var sender = await _userRepository.GetByIdAsync(userId);
            await _notificationRepository.AddAsync(NotificationFactory.Create(
                target.Id,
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
            var userId = _currentUserService.UserId;
            var match = await _matchRepository.GetByIdAsync(matchId)
                ?? throw new NotFoundExceptions("Không tìm thấy yêu cầu ghép phòng");

            if (match.TargetId != userId)
            {
                throw new AuthorizationException("Chỉ người nhận lời mời mới có thể phản hồi");
            }

            if (!Enum.TryParse<MatchStatusEnum>(status, true, out var matchStatus)
                || (matchStatus != MatchStatusEnum.ACCEPTED && matchStatus != MatchStatusEnum.REJECTED))
            {
                throw BadRequest("Trạng thái không hợp lệ");
            }

            if (match.Status != MatchStatusEnum.PENDING)
            {
                throw BadRequest("Lời mời này đã được xử lý");
            }

            match.Status = matchStatus;
            match.UpdatedAt = DateTime.UtcNow;
            _matchRepository.Update(match);

            if (matchStatus == MatchStatusEnum.ACCEPTED)
            {
                var accepter = await _userRepository.GetByIdAsync(userId);
                await _notificationRepository.AddAsync(NotificationFactory.Create(
                    match.RequesterId,
                    "Lời mời ghép phòng được chấp nhận",
                    $"{accepter?.FullName ?? "Một người dùng"} đã chấp nhận lời mời ở ghép của bạn.",
                    "ROOMMATE_ACCEPTED",
                    "ROOMMATE_MATCH",
                    match.Id));
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { matchId = match.Id, status = match.Status.ToString() }, "Cập nhật trạng thái thành công");
        }

        public async Task<ApiResponse<List<ActiveRoomItemDto>>> GetMyActiveRoomsAsync()
        {
            var userId = _currentUserService.UserId;
            var activePeriods = await GetActivePeriodsAsync(userId);

            var rooms = activePeriods
                .Where(p => p.Room != null)
                .Select(p => ToActiveRoomItemDto(p.Room, p.Id, p.ActualPrice, p.StartDate, p.EndDate, "Khu trọ"))
                .ToList();

            return ApiResponse<List<ActiveRoomItemDto>>.Ok(rooms);
        }

        public async Task<ApiResponse<object>> InviteRoommateAsync(Guid targetUserId, string? roomIdStr)
        {
            var userId = _currentUserService.UserId;
            var target = await GetRequestTargetAsync(userId, targetUserId);

            if (!Guid.TryParse(roomIdStr, out var roomId) || roomId == Guid.Empty)
            {
                throw BadRequest("Vui lòng chọn phòng để gửi lời mời ở ghép");
            }

            // Only rooms the sender is currently renting can be offered
            var period = (await GetActivePeriodsAsync(userId)).FirstOrDefault(p => p.RoomId == roomId)
                ?? throw BadRequest("Bạn chỉ có thể mời vào phòng bạn đang thuê");

            var match = await _matchRepository.FristOrDefaultAsync(new RoommateMatchBetweenUsersSpecification(userId, target.Id));
            if (match?.Status == MatchStatusEnum.BLOCKED)
            {
                throw BadRequest("Không thể gửi lời mời cho người dùng này");
            }

            var sender = await _userRepository.GetByIdAsync(userId);
            await _notificationRepository.AddAsync(NotificationFactory.Create(
                target.Id,
                "Lời mời vào ở cùng phòng",
                $"{sender?.FullName ?? "Bạn của bạn"} vừa mời bạn ở ghép tại phòng: {period.Room?.Title ?? "Phòng trọ"}.",
                "ROOM_INVITATION",
                "ROOM",
                roomId));

            // An already accepted match stays accepted; otherwise the invitation (re)opens a pending request
            if (match == null)
            {
                match = NewPendingMatch(userId, target.Id, await ScoreAgainstAsync(userId, target));
                await _matchRepository.AddAsync(match);
            }
            else if (match.Status != MatchStatusEnum.ACCEPTED)
            {
                ResetToPending(match, userId, target.Id, await ScoreAgainstAsync(userId, target));
                _matchRepository.Update(match);
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { invited = true, roomId = roomId, matchId = match.Id }, "Đã gửi lời mời ở ghép thành công");
        }

        // Active tenant other than the current user, loaded with their lifestyle profile
        private async Task<User> GetRequestTargetAsync(Guid userId, Guid targetId)
        {
            if (targetId == Guid.Empty)
            {
                throw BadRequest("Người nhận không hợp lệ");
            }
            if (targetId == userId)
            {
                throw BadRequest("Bạn không thể gửi lời mời cho chính mình");
            }

            var target = await _userRepository.GetFirstWithProfileAsync(new UserIdSpecification(targetId));
            if (target == null || target.Status != UserStatusEnum.ACTIVE || target.Role != UserRoleEnum.TENANT)
            {
                throw new NotFoundExceptions("Không tìm thấy người dùng");
            }
            return target;
        }

        private async Task<decimal> ScoreAgainstAsync(Guid userId, User target)
        {
            var myProfile = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(userId));
            return _compatibilityCalculator.Calculate(myProfile, target.LifestyleProfile);
        }

        private Task<List<RoomRentalPeriod>> GetActivePeriodsAsync(Guid userId)
        {
            return _rentalPeriodRepository.GetWithRoomDetailsAsync(
                new RentalPeriodByUserSpecification(userId).And(new RentalPeriodActiveSpecification()));
        }

        private static void ResetToPending(RoommateMatch match, Guid requesterId, Guid targetId, decimal compatibilityScore)
        {
            match.RequesterId = requesterId;
            match.TargetId = targetId;
            match.Status = MatchStatusEnum.PENDING;
            match.CompatibilityScore = compatibilityScore;
            match.UpdatedAt = DateTime.UtcNow;
        }

        private static CustomExceptions BadRequest(string message)
        {
            return new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, message);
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
