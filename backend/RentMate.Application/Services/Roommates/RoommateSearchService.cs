using RentMate.Application.Dtos;
using RentMate.Application.Exceptions;
using RentMate.Application.Mapper;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Services.Rooms;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications.Lifestyles;
using RentMate.Domain.Specifications.Messages;
using RentMate.Domain.Specifications.Roommates;
using RentMate.Domain.Specifications.Users;
using Microsoft.AspNetCore.Http;
using System.Globalization;
using System.Linq.Expressions;
using System.Text;
using System.Text.RegularExpressions;

namespace RentMate.Application.Services.Roommates
{
    public class RoommateSearchService : IRoommateSearchService
    {
        private const int DefaultLimit = 10;
        private const int MaxLimit = 50;
        private const int MaxSearchCandidates = 500;
        private const decimal TextWeight = 0.65m;
        private const decimal LifestyleWeight = 0.35m;
        private const int FavoriteWeight = 3;
        private const int PreorderWeight = 5;
        private const string ViewInteraction = "view";

        private readonly IUnitOfWork _unitOfWork;
        private readonly IUserRepository _userRepository;
        private readonly ILifestyleProfileRepository _lifestyleProfileRepository;
        private readonly IUserInterestRepository _userInterestRepository;
        private readonly IUserPreferenceDistrictRepository _preferenceDistrictRepository;
        private readonly IRoommateMatchRepository _matchRepository;
        private readonly IRoomRepository _roomRepository;
        private readonly IUserRoomInteractionRepository _interactionRepository;
        private readonly IFavoriteRoomRepository _favoriteRoomRepository;
        private readonly IPreorderRepository _preorderRepository;
        private readonly IRoomQueryService _roomQueryService;
        private readonly ICurrentUserService _currentUserService;
        private readonly ICompatibilityCalculator _compatibilityCalculator;

        public RoommateSearchService(
            IUnitOfWork unitOfWork,
            IUserRepository userRepository,
            ILifestyleProfileRepository lifestyleProfileRepository,
            IUserInterestRepository userInterestRepository,
            IUserPreferenceDistrictRepository preferenceDistrictRepository,
            IRoommateMatchRepository matchRepository,
            IRoomRepository roomRepository,
            IUserRoomInteractionRepository interactionRepository,
            IFavoriteRoomRepository favoriteRoomRepository,
            IPreorderRepository preorderRepository,
            IRoomQueryService roomQueryService,
            ICurrentUserService currentUserService,
            ICompatibilityCalculator compatibilityCalculator)
        {
            _unitOfWork = unitOfWork;
            _userRepository = userRepository;
            _lifestyleProfileRepository = lifestyleProfileRepository;
            _userInterestRepository = userInterestRepository;
            _preferenceDistrictRepository = preferenceDistrictRepository;
            _matchRepository = matchRepository;
            _roomRepository = roomRepository;
            _interactionRepository = interactionRepository;
            _favoriteRoomRepository = favoriteRoomRepository;
            _preorderRepository = preorderRepository;
            _roomQueryService = roomQueryService;
            _currentUserService = currentUserService;
            _compatibilityCalculator = compatibilityCalculator;
        }

        // ==================== Suggestions ====================

        public async Task<ApiResponse<List<RoommateSuggestionItemDto>>> GetSuggestionsAsync(int limit, IReadOnlyDictionary<string, decimal>? weights)
        {
            var userId = _currentUserService.UserId;
            limit = NormalizeLimit(limit);

            var me = await _userRepository.GetByIdAsync(userId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");
            var myLifestyle = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(userId));
            var myInterests = (await LoadProfileExtrasAsync(new List<User> { me }))[userId].Interests;

            var candidates = await _userRepository.ToListAsync(
                new UserNotIdSpecification(userId)
                    .And(new UserRoleIdSpecification(UserRoleEnum.TENANT))
                    .And(new UserStatusSpecification(UserStatusEnum.ACTIVE)),
                ProfileIncludes(),
                q => q.OrderByDescending(u => u.UpdatedAt),
                page: 1,
                size: MaxSearchCandidates);

            // Gender is stored as "MALE"/"Nam"/... so it is compared after normalizing, in memory.
            // Users who have not set a gender see everyone.
            var myGender = LifestyleValueNormalizer.NormalizeGender(me.Gender);
            if (myGender != null)
            {
                candidates = candidates.Where(u => LifestyleValueNormalizer.NormalizeGender(u.Gender) == myGender).ToList();
            }

            var matchStatusByUser = await LoadMatchStatusesAsync(userId);
            candidates = candidates
                .Where(u => matchStatusByUser.GetValueOrDefault(u.Id) != MatchStatusEnum.BLOCKED.ToString())
                .Where(u => u.Preference?.RoomType == RoomTypeEnum.SHARED)
                .ToList();

            var profiles = await LoadProfileExtrasAsync(candidates);

            var ranked = candidates
                .Select(u => (User: u, Score: _compatibilityCalculator.Calculate(myLifestyle, u.LifestyleProfile, myInterests, profiles[u.Id].Interests, weights)))
                .OrderByDescending(x => x.Score)
                .Take(limit)
                .ToList();

            var data = ranked.Select(x =>
            {
                var extras = profiles[x.User.Id];
                return new RoommateSuggestionItemDto
                {
                    User = x.User.ToRoommateSearchUserDto(),
                    Lifestyle = x.User.LifestyleProfile.ToRoommateSearchLifestyleDto(extras.Interests),
                    Preference = x.User.Preference.ToRoommateSearchPreferenceDto(extras.Districts),
                    MatchScore = x.Score,
                    IsSameGender = myGender != null && LifestyleValueNormalizer.NormalizeGender(x.User.Gender) == myGender,
                    MatchStatus = matchStatusByUser.GetValueOrDefault(x.User.Id),
                    MatchHighlights = _compatibilityCalculator.GetHighlights(myLifestyle, x.User.LifestyleProfile)
                };
            }).ToList();

            return ApiResponse<List<RoommateSuggestionItemDto>>.Ok(data);
        }

        // ==================== Free-text search ====================

        public async Task<ApiResponse<List<RoommateSearchResultDto>>> SearchRoommatesAsync(string? query, int limit)
        {
            var userId = _currentUserService.UserId;
            limit = NormalizeLimit(limit);

            var text = query?.Trim();
            if (string.IsNullOrEmpty(text))
            {
                throw BadRequest("Vui lòng nhập mô tả người ở ghép bạn muốn tìm");
            }

            var me = await _userRepository.GetByIdAsync(userId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");
            var isStaff = me.Role == UserRoleEnum.ADMIN || me.Role == UserRoleEnum.MODERATOR;
            var vipActive = me.IsVip && (me.VipExpiresAt == null || me.VipExpiresAt > DateTime.UtcNow);
            if (!vipActive && !isStaff)
            {
                throw new AuthorizationException("Tính năng tìm kiếm AI chỉ dành cho thành viên VIP");
            }

            var myLifestyle = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(userId));

            var candidates = await _userRepository.ToListAsync(
                new UserNotIdSpecification(userId)
                    .And(new UserRoleIdSpecification(UserRoleEnum.TENANT))
                    .And(new UserStatusSpecification(UserStatusEnum.ACTIVE)),
                ProfileIncludes(),
                q => q.OrderByDescending(u => u.UpdatedAt),
                page: 1,
                size: MaxSearchCandidates);

            candidates = candidates
                .Where(u => u.Preference?.RoomType == RoomTypeEnum.SHARED)
                .ToList();
            var profiles = await LoadProfileExtrasAsync(candidates);
            var normalizedQuery = Normalize(text);
            var criteria = SearchCriteria.Where(c => c.Matches(normalizedQuery)).ToList();
            var budget = ParseBudget(normalizedQuery);

            var results = new List<(RoommateSearchResultDto Dto, int Hits)>();
            foreach (var user in candidates)
            {
                var extras = profiles[user.Id];
                var reasons = new List<string>();
                var checks = 0;
                var hits = 0;

                foreach (var criterion in criteria)
                {
                    checks++;
                    if (criterion.IsSatisfied(user, user.LifestyleProfile))
                    {
                        hits++;
                        reasons.Add(criterion.Label);
                    }
                }

                if (budget.HasValue)
                {
                    checks++;
                    if (BudgetFits(user.Preference, budget.Value))
                    {
                        hits++;
                        reasons.Add($"ngân sách phù hợp ~{budget.Value / 1_000_000m:0.#} triệu");
                    }
                }

                // Free-text: interests, preferred districts, occupation named in the query
                var keywordHits = extras.Interests.Where(i => ContainsPhrase(normalizedQuery, i)).ToList();
                var districtHits = extras.Districts.Select(d => d.District).Where(d => ContainsPhrase(normalizedQuery, d)).Distinct().ToList();
                var occupation = user.LifestyleProfile?.OccupationType;
                var occupationHit = !string.IsNullOrWhiteSpace(occupation) && ContainsPhrase(normalizedQuery, occupation);

                if (keywordHits.Count > 0)
                {
                    checks++;
                    hits++;
                    reasons.Add($"cùng sở thích {string.Join(", ", keywordHits.Take(3))}");
                }
                if (districtHits.Count > 0)
                {
                    checks++;
                    hits++;
                    reasons.Add($"muốn ở khu vực {string.Join(", ", districtHits.Take(2))}");
                }
                if (occupationHit)
                {
                    checks++;
                    hits++;
                    reasons.Add($"nghề nghiệp: {occupation}");
                }

                var understoodSomething = criteria.Count > 0 || budget.HasValue;
                if (hits == 0 && understoodSomething)
                {
                    continue; // nothing the user asked for matches this person
                }

                var lifestyleScore = _compatibilityCalculator.Calculate(myLifestyle, user.LifestyleProfile);
                var textScore = checks == 0 ? 0m : hits * 100m / Math.Max(checks, criteria.Count + (budget.HasValue ? 1 : 0));
                var similarity = Math.Round(TextWeight * textScore + LifestyleWeight * lifestyleScore, 1);

                var reason = reasons.Count > 0
                    ? $"Phù hợp với yêu cầu: {string.Join("; ", reasons)}. Độ tương thích lối sống {lifestyleScore:0}%."
                    : $"Không khớp từ khóa cụ thể, gợi ý theo độ tương thích lối sống {lifestyleScore:0}%.";

                results.Add((new RoommateSearchResultDto
                {
                    User = user.ToRoommateSearchUserDto(),
                    Lifestyle = user.LifestyleProfile.ToRoommateSearchLifestyleDto(extras.Interests),
                    Preference = user.Preference.ToRoommateSearchPreferenceDto(extras.Districts),
                    SimilarityScore = similarity,
                    AiReason = reason
                }, hits));
            }

            var ranked = results
                .OrderByDescending(r => r.Dto.SimilarityScore)
                .ThenByDescending(r => r.Hits)
                .Take(limit)
                .Select(r => r.Dto)
                .ToList();

            return ApiResponse<List<RoommateSearchResultDto>>.Ok(ranked);
        }

        // ==================== Area activity ====================

        public async Task<AreaSearchersResponse> GetTopSearchersByAreaAsync(string? area, int limit)
        {
            var userId = _currentUserService.UserId;
            limit = NormalizeLimit(limit);

            var areaText = area?.Trim();
            if (string.IsNullOrEmpty(areaText))
            {
                throw BadRequest("Vui lòng chọn khu vực");
            }

            var rooms = await _roomRepository.ToListAsync(new RoomInAreaSpecification(areaText));
            var response = new AreaSearchersResponse
            {
                Success = true,
                Message = "Thành công",
                Data = new List<AreaSearcherItemDto>(),
                Area = areaText,
                TotalRoomsInArea = rooms.Count
            };
            if (rooms.Count == 0)
            {
                return response;
            }

            var roomIds = rooms.Select(r => r.Id).ToList();
            var interactions = await _interactionRepository.ToListAsync(new UserRoomInteractionByRoomsSpecification(roomIds));
            var favorites = await _favoriteRoomRepository.ToListAsync(new FavoriteRoomByRoomsSpecification(roomIds));
            var preorders = await _preorderRepository.ToListAsync(new PreorderByRoomsSpecification(roomIds));

            var activity = new Dictionary<Guid, AreaSearcherActivityDto>();
            AreaSearcherActivityDto For(Guid id) => activity.TryGetValue(id, out var a) ? a : activity[id] = new AreaSearcherActivityDto();

            // Favorites are counted from favorite_rooms; skip "favorite" interactions to avoid double counting
            foreach (var i in interactions.Where(i => !string.Equals(i.InteractionType, "favorite", StringComparison.OrdinalIgnoreCase)))
                For(i.UserId).Views++;
            foreach (var f in favorites)
                For(f.UserId).Favorites++;
            foreach (var p in preorders)
                For(p.UserId).Preorders++;

            activity.Remove(userId);
            foreach (var a in activity.Values)
            {
                a.TotalScore = a.Views + FavoriteWeight * a.Favorites + PreorderWeight * a.Preorders;
            }
            if (activity.Count == 0)
            {
                return response;
            }

            var users = await _userRepository.ToListAsync(
                new UserIdInSpecification(activity.Keys)
                    .And(new UserRoleIdSpecification(UserRoleEnum.TENANT))
                    .And(new UserStatusSpecification(UserStatusEnum.ACTIVE)),
                ProfileIncludes());

            var topUsers = users
                .Where(u => u.Preference?.RoomType == RoomTypeEnum.SHARED)
                .OrderByDescending(u => activity[u.Id].TotalScore)
                .ThenByDescending(u => activity[u.Id].Preorders)
                .Take(limit)
                .ToList();

            var me = await _userRepository.GetByIdAsync(userId);
            var myLifestyle = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(userId));
            var matchStatusByUser = await LoadMatchStatusesAsync(userId);
            var profiles = await LoadProfileExtrasAsync(topUsers);

            response.Data = topUsers.Select(u =>
            {
                var extras = profiles[u.Id];
                return new AreaSearcherItemDto
                {
                    User = u.ToRoommateSearchUserDto(),
                    Lifestyle = u.LifestyleProfile.ToRoommateSearchLifestyleDto(extras.Interests),
                    Preference = u.Preference.ToRoommateSearchPreferenceDto(extras.Districts),
                    MatchScore = _compatibilityCalculator.Calculate(myLifestyle, u.LifestyleProfile),
                    IsSameGender = me != null && LifestyleValueNormalizer.NormalizeGender(me.Gender) is { } g && LifestyleValueNormalizer.NormalizeGender(u.Gender) == g,
                    MatchStatus = matchStatusByUser.GetValueOrDefault(u.Id),
                    ActivityInArea = activity[u.Id]
                };
            }).ToList();

            return response;
        }

        // ==================== Room detail with tracking ====================

        public async Task<ApiResponse<RoomDetailDto>> GetRoomForRoommateSearchAsync(Guid roomId)
        {
            var result = await _roomQueryService.GetRoomByIdAsync(roomId);
            if (!result.Success || result.Data == null)
            {
                throw new NotFoundExceptions("Không tìm thấy thông tin phòng trọ");
            }

            var room = await _roomRepository.GetByIdAsync(roomId);
            if (room != null)
            {
                room.SearchCount += 1;
            }

            // Logged-in viewers feed the "top searchers by area" ranking
            var userId = _currentUserService.CurrentUserId;
            if (userId.HasValue)
            {
                await _interactionRepository.AddAsync(new UserRoomInteraction
                {
                    Id = Guid.NewGuid(),
                    UserId = userId.Value,
                    RoomId = roomId,
                    InteractionType = ViewInteraction,
                    CreatedAt = DateTime.UtcNow
                });
            }

            await _unitOfWork.SaveChangesAsync();
            return result;
        }

        // ==================== Helpers ====================

        private sealed record ProfileExtras(List<string> Interests, List<UserPreferenceDistrict> Districts);

        private static List<Expression<Func<User, object>>> ProfileIncludes()
        {
            return new List<Expression<Func<User, object>>> { u => u.LifestyleProfile!, u => u.Preference! };
        }

        // Latest match status with each other user, keyed by that user's id
        private async Task<Dictionary<Guid, string>> LoadMatchStatusesAsync(Guid userId)
        {
            return (await _matchRepository.ToListAsync(
                    new RoommateMatchInvolvingUserSpecification(userId),
                    orderBy: q => q.OrderByDescending(m => m.UpdatedAt)))
                .GroupBy(m => m.RequesterId == userId ? m.TargetId : m.RequesterId)
                .ToDictionary(g => g.Key, g => g.First().Status.ToString());
        }

        // Interests and preferred districts need a second level of includes, so load them in two batched queries
        private async Task<Dictionary<Guid, ProfileExtras>> LoadProfileExtrasAsync(List<User> users)
        {
            var userIds = users.Select(u => u.Id).ToList();
            var preferenceIds = users.Where(u => u.Preference != null).Select(u => u.Preference!.Id).ToList();

            var interests = userIds.Count == 0
                ? new List<UserInterest>()
                : await _userInterestRepository.ToListAsync(
                    new UserInterestByUsersSpecification(userIds),
                    new List<Expression<Func<UserInterest, object>>> { ui => ui.Interest });
            var districts = preferenceIds.Count == 0
                ? new List<UserPreferenceDistrict>()
                : await _preferenceDistrictRepository.ToListAsync(new UserPreferenceDistrictByPreferencesSpecification(preferenceIds));

            var interestsByUser = interests
                .Where(ui => ui.Interest != null)
                .GroupBy(ui => ui.UserId)
                .ToDictionary(g => g.Key, g => g.Select(ui => ui.Interest.Name).Distinct().ToList());
            var districtsByPreference = districts
                .GroupBy(d => d.PreferenceId)
                .ToDictionary(g => g.Key, g => g.ToList());

            return users.ToDictionary(
                u => u.Id,
                u => new ProfileExtras(
                    interestsByUser.GetValueOrDefault(u.Id) ?? new List<string>(),
                    u.Preference != null ? districtsByPreference.GetValueOrDefault(u.Preference.Id) ?? new List<UserPreferenceDistrict>() : new List<UserPreferenceDistrict>()));
        }

        private static int NormalizeLimit(int limit)
        {
            return limit <= 0 ? DefaultLimit : Math.Min(limit, MaxLimit);
        }

        private static bool BudgetFits(UserPreference? preference, decimal budget)
        {
            if (preference == null || (preference.BudgetMin == null && preference.BudgetMax == null)) return false;
            var tolerance = budget * 0.2m;
            var min = preference.BudgetMin ?? 0;
            var max = preference.BudgetMax ?? decimal.MaxValue;
            return budget + tolerance >= min && budget - tolerance <= max;
        }

        // "3 triệu", "3tr", "2.5 trieu", "3m" → VND
        private static decimal? ParseBudget(string normalizedQuery)
        {
            var match = Regex.Match(normalizedQuery, @"(\d+(?:[.,]\d+)?)\s*(trieu|tr|m)\b");
            if (!match.Success) return null;
            var number = match.Groups[1].Value.Replace(',', '.');
            return decimal.TryParse(number, NumberStyles.Number, CultureInfo.InvariantCulture, out var value)
                ? value * 1_000_000m
                : null;
        }

        private static bool ContainsPhrase(string normalizedQuery, string value)
        {
            var phrase = Normalize(value).Replace('_', ' ').Trim();
            return phrase.Length >= 3 && $" {normalizedQuery} ".Contains($" {phrase} ");
        }

        // Lowercase, strip Vietnamese diacritics, collapse punctuation to single spaces.
        private static string Normalize(string text)
        {
            var decomposed = text.ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
            var stripped = new string(decomposed.Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
            var sb = new StringBuilder(stripped.Length);
            for (var i = 0; i < stripped.Length; i++)
            {
                var c = stripped[i];
                // Keep decimal separators inside numbers ("2.5 trieu"), everything else non-alphanumeric becomes a space
                var isDecimalSeparator = (c == '.' || c == ',')
                    && i > 0 && i < stripped.Length - 1
                    && char.IsDigit(stripped[i - 1]) && char.IsDigit(stripped[i + 1]);
                sb.Append(char.IsLetterOrDigit(c) || isDecimalSeparator ? c : ' ');
            }
            return Regex.Replace(sb.ToString(), @"\s+", " ").Trim();
        }

        private static CustomExceptions BadRequest(string message)
        {
            return new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, message);
        }

        private static bool Has(string? value, params string[] needles)
        {
            return !string.IsNullOrEmpty(value) && needles.Any(n => value.Contains(n, StringComparison.OrdinalIgnoreCase));
        }

        // A lifestyle requirement recognised in the query (keywords are diacritic-free, matched as whole phrases).
        private sealed class SearchCriterion
        {
            public string Label { get; }
            private readonly string[] _keywords;
            private readonly string[] _excludedBy;
            private readonly Func<User, LifestyleProfile?, bool> _predicate;

            public SearchCriterion(string label, string[] keywords, Func<User, LifestyleProfile?, bool> predicate, params string[] excludedBy)
            {
                Label = label;
                _keywords = keywords;
                _predicate = predicate;
                _excludedBy = excludedBy;
            }

            public bool Matches(string normalizedQuery)
            {
                var padded = $" {normalizedQuery} ";
                return _keywords.Any(k => padded.Contains($" {k} "))
                    && !_excludedBy.Any(k => padded.Contains($" {k} "));
            }

            public bool IsSatisfied(User user, LifestyleProfile? lifestyle) => _predicate(user, lifestyle);
        }

        private static readonly List<SearchCriterion> SearchCriteria = new()
        {
            new("không hút thuốc", new[] { "khong hut thuoc", "khong thuoc la", "non smoker", "no smoking", "khong hut" },
                (_, l) => l != null && !l.Smoking),
            new("có hút thuốc", new[] { "hut thuoc", "smoker", "smoking" },
                (_, l) => l != null && l.Smoking, "khong hut thuoc", "khong hut", "no smoking", "non smoker"),
            new("không uống rượu bia", new[] { "khong uong ruou", "khong ruou bia", "khong nhau", "khong uong bia", "no drinking" },
                (_, l) => l != null && !l.Drinking),
            new("có uống rượu bia", new[] { "uong ruou", "ruou bia", "nhau", "uong bia", "drinking" },
                (_, l) => l != null && l.Drinking, "khong uong ruou", "khong ruou bia", "khong nhau", "khong uong bia", "no drinking"),
            new("không nuôi thú cưng", new[] { "khong thu cung", "khong nuoi thu cung", "khong nuoi cho meo", "no pets", "no pet" },
                (_, l) => l != null && !l.PetsAllowed),
            new("chấp nhận thú cưng", new[] { "thu cung", "nuoi cho", "nuoi meo", "cho meo", "pet", "pets" },
                (_, l) => l != null && l.PetsAllowed, "khong thu cung", "khong nuoi thu cung", "khong nuoi cho meo", "no pets", "no pet"),
            new("sạch sẽ, gọn gàng", new[] { "sach se", "sach", "gon gang", "ngan nap", "clean", "tidy" },
                (_, l) => l != null && Has(l.Cleanliness, "HIGH", "CLEAN", "VERY")),
            new("dậy sớm, ngủ sớm", new[] { "day som", "ngu som", "early bird", "early" },
                (_, l) => l != null && Has(l.SleepSchedule, "EARLY")),
            new("hay thức khuya", new[] { "cu dem", "thuc khuya", "ngu muon", "night owl", "night" },
                (_, l) => l != null && Has(l.SleepSchedule, "NIGHT", "LATE")),
            new("thích yên tĩnh", new[] { "yen tinh", "it on", "khong on ao", "quiet" },
                (_, l) => l != null && (Has(l.NoiseTolerance, "LOW") || Has(l.SocialLevel, "INTROVERT"))),
            new("hướng nội", new[] { "huong noi", "introvert", "it noi" },
                (_, l) => l != null && (Has(l.SocialLevel, "INTROVERT") || (l.PersonalityType?.StartsWith("I", StringComparison.OrdinalIgnoreCase) ?? false))),
            new("hướng ngoại, hòa đồng", new[] { "huong ngoai", "extrovert", "hoa dong", "vui ve", "coi mo" },
                (_, l) => l != null && (Has(l.SocialLevel, "EXTROVERT", "BALANCED") || (l.PersonalityType?.StartsWith("E", StringComparison.OrdinalIgnoreCase) ?? false))),
            new("ít dẫn khách về", new[] { "it khach", "khong dan ban", "it dan ban", "khong dan khach", "it dan khach" },
                (_, l) => l != null && Has(l.GuestFrequency, "RARE", "NEVER")),
            new("làm việc tại nhà", new[] { "lam viec tai nha", "lam o nha", "wfh", "work from home", "remote" },
                (_, l) => l != null && l.WorkFromHome),
            new("là sinh viên", new[] { "sinh vien", "student", "hoc sinh" },
                (_, l) => l != null && Has(l.OccupationType, "STUDENT", "sinh vien", "sinh viên")),
            new("người đi làm", new[] { "di lam", "nhan vien", "van phong", "cong so", "office", "worker" },
                (_, l) => l != null && !string.IsNullOrEmpty(l.OccupationType) && !Has(l.OccupationType, "STUDENT", "sinh vien", "sinh viên")),
            new("nữ", new[] { "nu", "gioi tinh nu", "female", "con gai", "ban nu" },
                (u, _) => Has(u.Gender, "FEMALE", "NU", "NỮ")),
            new("nam", new[] { "gioi tinh nam", "nguoi nam", "male", "con trai", "ban nam" },
                (u, _) => string.Equals(u.Gender, "MALE", StringComparison.OrdinalIgnoreCase) || string.Equals(u.Gender, "NAM", StringComparison.OrdinalIgnoreCase)),
        };
    }
}
