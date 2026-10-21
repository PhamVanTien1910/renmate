using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Rooms;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Search
{
    /// <summary>
    /// The backend has no CLIP / vision or speech-to-text provider configured, so:
    /// - image search runs the regular room search with the submitted filters and ranks the
    ///   candidates by how well they match the optional text hint (and distance when lat/lng is sent);
    /// - voice transcription returns 503.
    /// </summary>
    public class RoomSearchService : IRoomSearchService
    {
        private const long MaxImageBytes = 5 * 1024 * 1024;
        private const int CandidateLimit = 200;
        private const int ResultLimit = 20;
        private const string ImageFallbackMode = "image_fallback";
        private const string TextFallbackMode = "text_fallback";

        private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
        {
            "có", "và", "với", "cho", "của", "là", "các", "những", "một", "này", "rất", "phòng",
            "the", "and", "with", "for", "room", "of", "an"
        };

        private readonly ICurrentUserService _currentUserService;
        private readonly IUserRepository _userRepository;
        private readonly IRoomRepository _roomRepository;

        public RoomSearchService(ICurrentUserService currentUserService, IUserRepository userRepository, IRoomRepository roomRepository)
        {
            _currentUserService = currentUserService;
            _userRepository = userRepository;
            _roomRepository = roomRepository;
        }

        public async Task<SearchApiResponse<List<ImageSearchRoomItemDto>>> SearchByImageAsync(IFormFile? file, ImageSearchRequestDto request)
        {
            await EnsureVipAsync();
            ValidateImage(file);

            var candidates = await _roomRepository.GetPagedWithDetailsAsync(
                BuildSpecification(request),
                q => q.OrderByDescending(r => r.SearchCount).ThenByDescending(r => r.CreatedAt),
                1, CandidateLimit);

            var hintTokens = Tokenize(request.TextHint);
            var hasLocation = request.Lat.HasValue && request.Lng.HasValue;

            var ranked = candidates.Data!
                .Select(room => new { room, score = Score(room, hintTokens, request) })
                .OrderByDescending(x => x.score)
                .ThenByDescending(x => x.room.CreatedAt)
                .Take(ResultLimit)
                .Select(x => x.room.ToImageSearchRoomItemDto(x.score))
                .ToList();

            var message = hintTokens.Count > 0 || hasLocation
                ? "Máy chủ chưa hỗ trợ nhận diện ảnh; kết quả được xếp hạng theo mô tả và bộ lọc tìm kiếm."
                : "Máy chủ chưa hỗ trợ nhận diện ảnh; kết quả dựa trên bộ lọc tìm kiếm.";

            return new SearchApiResponse<List<ImageSearchRoomItemDto>>
            {
                Success = true,
                Message = message,
                Data = ranked,
                SearchMode = ImageFallbackMode
            };
        }

        public async Task<SearchApiResponse<List<ImageSearchRoomItemDto>>> SearchByTextAsync(string? q)
        {
            _ = _currentUserService.UserId;

            var tokens = Tokenize(q);
            if (tokens.Count == 0)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vui lòng nhập mô tả phòng cần tìm.");
            }

            var request = new ImageSearchRequestDto { TextHint = q };
            var candidates = await _roomRepository.GetPagedWithDetailsAsync(
                BuildSpecification(request),
                query => query.OrderByDescending(r => r.SearchCount).ThenByDescending(r => r.CreatedAt),
                1, CandidateLimit);

            var ranked = candidates.Data!
                .Select(room => new { room, score = Score(room, tokens, request) })
                .Where(x => x.score > 0)
                .OrderByDescending(x => x.score)
                .ThenByDescending(x => x.room.CreatedAt)
                .Take(ResultLimit)
                .Select(x => x.room.ToImageSearchRoomItemDto(x.score))
                .ToList();

            return new SearchApiResponse<List<ImageSearchRoomItemDto>>
            {
                Success = true,
                Message = "Kết quả được xếp hạng theo mức độ khớp với mô tả.",
                Data = ranked,
                SearchMode = TextFallbackMode
            };
        }

        public Task<ApiResponse<object>> TranscribeAsync(IFormFile? file)
        {
            _ = _currentUserService.UserId;

            if (file == null || file.Length == 0)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Không có file âm thanh nào được tải lên.");
            }

            throw new CustomExceptions(StatusCodes.Status503ServiceUnavailable, ErrorCodeEnums.ServerError,
                "Tính năng chuyển giọng nói thành văn bản chưa được cấu hình trên máy chủ. Vui lòng nhập từ khóa bằng bàn phím.");
        }

        // ---------------------------------------------------------

        private async Task EnsureVipAsync()
        {
            var userId = _currentUserService.UserId;
            if (Enum.TryParse<UserRoleEnum>(_currentUserService.UserRole, true, out var role)
                && (role == UserRoleEnum.ADMIN || role == UserRoleEnum.MODERATOR))
            {
                return;
            }

            var user = await _userRepository.GetByIdAsync(userId);
            var isVip = user != null && user.IsVip && (!user.VipExpiresAt.HasValue || user.VipExpiresAt.Value > DateTime.UtcNow);
            if (!isVip)
            {
                throw new AuthorizationException("Tìm kiếm bằng ảnh chỉ dành cho thành viên VIP.");
            }
        }

        private static void ValidateImage(IFormFile? file)
        {
            if (file == null || file.Length == 0)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vui lòng chọn ảnh để tìm kiếm.");
            }
            if (file.Length > MaxImageBytes)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Ảnh vượt quá dung lượng cho phép (5MB).");
            }
            if (string.IsNullOrEmpty(file.ContentType) || !file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Định dạng file không được hỗ trợ. Chỉ hỗ trợ ảnh JPG, PNG, WEBP.");
            }
        }

        private static Specification<Room> BuildSpecification(ImageSearchRequestDto r)
        {
            Specification<Room> spec = new RoomAvailableSpecification();

            if (RoomTypeParser.TryParse(r.RoomType, out var roomType))
                spec = spec.And(new RoomTypeSpecification(roomType));
            if (r.MinPrice.HasValue)
                spec = spec.And(new RoomMinPriceSpecification(r.MinPrice.Value));
            if (r.MaxPrice.HasValue)
                spec = spec.And(new RoomMaxPriceSpecification(r.MaxPrice.Value));
            if (r.MinArea.HasValue)
                spec = spec.And(new RoomMinAreaSpecification(r.MinArea.Value));
            if (r.MaxArea.HasValue)
                spec = spec.And(new RoomMaxAreaSpecification(r.MaxArea.Value));
            if (!string.IsNullOrWhiteSpace(r.District))
                spec = spec.And(new RoomDistrictSpecification(r.District.Trim()));
            if (!string.IsNullOrWhiteSpace(r.City))
                spec = spec.And(new RoomCitySpecification(r.City.Trim()));
            if (!string.IsNullOrWhiteSpace(r.Address))
                spec = spec.And(new RoomAddressSpecification(r.Address.Trim()));
            if (!string.IsNullOrWhiteSpace(r.Q))
                spec = spec.And(new RoomKeywordSpecification(r.Q.Trim()));

            var amenities = (r.Amenities ?? "")
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Distinct()
                .ToList();
            if (amenities.Count > 0)
                spec = spec.And(new RoomHasAmenitiesSpecification(amenities));

            return spec;
        }

        private static List<string> Tokenize(string? text)
        {
            if (string.IsNullOrWhiteSpace(text)) return new List<string>();
            return text.ToLowerInvariant()
                .Split(new[] { ' ', ',', '.', ';', ':', '!', '?', '-', '/', '(', ')', '\t', '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries)
                .Where(t => t.Length >= 2 && !StopWords.Contains(t))
                .Distinct()
                .ToList();
        }

        private static double Score(Room room, List<string> hintTokens, ImageSearchRequestDto r)
        {
            double? textScore = null;
            if (hintTokens.Count > 0)
            {
                var haystack = string.Join(' ', new[]
                {
                    room.Title, room.RoomName, room.Description, room.Rental?.Location?.Address,
                    string.Join(' ', room.Amenities.Select(a => a.Amenity?.Name ?? ""))
                }.Where(s => !string.IsNullOrEmpty(s))).ToLowerInvariant();

                textScore = hintTokens.Count(t => haystack.Contains(t)) / (double)hintTokens.Count;
            }

            double? proximity = null;
            var lat = room.Rental?.Location?.Latitude;
            var lng = room.Rental?.Location?.Longitude;
            if (r.Lat.HasValue && r.Lng.HasValue && lat.HasValue && lng.HasValue)
            {
                var km = HaversineKm(r.Lat.Value, r.Lng.Value, lat.Value, lng.Value);
                proximity = 1.0 / (1.0 + km / 5.0);
            }

            var score = (textScore, proximity) switch
            {
                (double t, double p) => 0.8 * t + 0.2 * p,
                (double t, null) => t,
                (null, double p) => p,
                _ => 0.0
            };
            return Math.Round(score, 4);
        }

        private static double HaversineKm(double lat1, double lng1, double lat2, double lng2)
        {
            const double R = 6371.0;
            double ToRad(double d) => d * Math.PI / 180.0;
            var dLat = ToRad(lat2 - lat1);
            var dLng = ToRad(lng2 - lng1);
            var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
                    + Math.Cos(ToRad(lat1)) * Math.Cos(ToRad(lat2)) * Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
            return 2 * R * Math.Asin(Math.Sqrt(a));
        }
    }
}
