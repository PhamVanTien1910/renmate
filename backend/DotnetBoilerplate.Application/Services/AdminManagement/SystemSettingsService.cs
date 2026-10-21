using System.Text.Json;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications.Admin;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    public class SystemSettingsService : ISystemSettingsService
    {
        private const int MaxBps = 10000;
        private const int MaxBaseMonths = 24;
        private const int MaxTextLength = 500;

        // Same conventions as the ASP.NET response serializer (camelCase, case-insensitive reads)
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly IUnitOfWork _unitOfWork;
        private readonly ISystemSettingRepository _systemSettingRepository;
        private readonly ICurrentUserService _currentUserService;

        public SystemSettingsService(
            IUnitOfWork unitOfWork,
            ISystemSettingRepository systemSettingRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _systemSettingRepository = systemSettingRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<SystemSettingsDataDto>> GetSettingsAsync()
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
            return ApiResponse<SystemSettingsDataDto>.Ok(await GetEffectiveSettingsAsync());
        }

        public async Task<ApiResponse<SystemSettingsDataDto>> UpdateSettingsAsync(UpdateSystemSettingsDto dto)
        {
            var adminId = _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
            if (dto.Settings == null || dto.Settings.Count == 0)
            {
                throw InvalidInput("Thiếu dữ liệu 'settings' cần cập nhật");
            }

            var unknownKeys = dto.Settings.Keys.Where(k => !SystemSettingKeys.All.Contains(k)).ToList();
            if (unknownKeys.Count > 0)
            {
                throw InvalidInput($"Khóa cài đặt không hợp lệ: {string.Join(", ", unknownKeys)}");
            }

            // Validate + normalise every value before touching the database
            var normalized = new Dictionary<string, string>();
            foreach (var (key, value) in dto.Settings)
            {
                normalized[key] = key switch
                {
                    SystemSettingKeys.PreorderDeposit => Serialize(ValidatePreorderDeposit(Deserialize<PreorderDepositSettingDto>(key, value))),
                    SystemSettingKeys.PlatformCommission => Serialize(ValidateCommission(Deserialize<PlatformCommissionSettingDto>(key, value))),
                    SystemSettingKeys.HomeBanner => Serialize(ValidateHomeBanner(Deserialize<HomeBannerSettingDto>(key, value))),
                    SystemSettingKeys.HomeLayout => Serialize(ValidateHomeLayout(Deserialize<HomeLayoutSettingDto>(key, value))),
                    _ => throw InvalidInput($"Khóa cài đặt không hợp lệ: {key}")
                };
            }

            var existing = await _systemSettingRepository.ToListAsync(new SystemSettingKeysSpecification(normalized.Keys));
            var now = DateTime.UtcNow;
            foreach (var (key, json) in normalized)
            {
                var setting = existing.FirstOrDefault(s => s.Key == key);
                if (setting == null)
                {
                    await _systemSettingRepository.AddAsync(new SystemSetting
                    {
                        Id = Guid.NewGuid(),
                        Key = key,
                        ValueJson = json,
                        UpdatedBy = adminId,
                        CreatedAt = now,
                        UpdatedAt = now
                    });
                }
                else
                {
                    setting.ValueJson = json;
                    setting.UpdatedBy = adminId;
                    setting.UpdatedAt = now;
                    _systemSettingRepository.Update(setting);
                }
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<SystemSettingsDataDto>.Ok(await GetEffectiveSettingsAsync(), "Cập nhật cài đặt hệ thống thành công");
        }

        public async Task<SystemSettingsDataDto> GetEffectiveSettingsAsync()
        {
            var stored = await _systemSettingRepository.ToListAsync(new SystemSettingKeysSpecification(SystemSettingKeys.All));
            var byKey = stored.ToDictionary(s => s.Key);

            var data = new SystemSettingsDataDto
            {
                Settings = new SystemSettingsValuesDto
                {
                    PreorderDeposit = ReadOrDefault<PreorderDepositSettingDto>(byKey, SystemSettingKeys.PreorderDeposit),
                    PlatformCommission = ReadOrDefault<PlatformCommissionSettingDto>(byKey, SystemSettingKeys.PlatformCommission),
                    HomeBanner = ReadOrDefault<HomeBannerSettingDto>(byKey, SystemSettingKeys.HomeBanner),
                    HomeLayout = ReadOrDefault<HomeLayoutSettingDto>(byKey, SystemSettingKeys.HomeLayout)
                }
            };

            foreach (var key in SystemSettingKeys.All)
            {
                data.Meta[key] = byKey.TryGetValue(key, out var s) && TryParse<object>(s.ValueJson, out _)
                    ? new SystemSettingMetaDto { Source = "db", UpdatedAt = s.UpdatedAt, UpdatedBy = s.UpdatedBy }
                    : new SystemSettingMetaDto { Source = "default" };
            }
            return data;
        }

        // ---------- validation ----------

        private static PreorderDepositSettingDto ValidatePreorderDeposit(PreorderDepositSettingDto v)
        {
            if (v.MinPercent < 0 || v.MaxPercent > 100 || v.MinPercent > v.MaxPercent)
            {
                throw InvalidInput("Tỷ lệ cọc tối thiểu/tối đa phải nằm trong khoảng 0–100 và tối thiểu ≤ tối đa");
            }
            if (v.DefaultPercent < v.MinPercent || v.DefaultPercent > v.MaxPercent)
            {
                throw InvalidInput("Tỷ lệ cọc mặc định phải nằm giữa tỷ lệ tối thiểu và tối đa");
            }
            if (v.BaseMonths < 1 || v.BaseMonths > MaxBaseMonths)
            {
                throw InvalidInput($"Số tháng cơ sở phải từ 1 đến {MaxBaseMonths}");
            }
            return v;
        }

        private static PlatformCommissionSettingDto ValidateCommission(PlatformCommissionSettingDto v)
        {
            if (v.PreorderFeeBps < 0 || v.PreorderFeeBps > MaxBps)
            {
                throw InvalidInput($"Phí nền tảng (bps) phải từ 0 đến {MaxBps}");
            }
            return v;
        }

        private static HomeBannerSettingDto ValidateHomeBanner(HomeBannerSettingDto v)
        {
            v.Title = (v.Title ?? string.Empty).Trim();
            v.Subtitle = (v.Subtitle ?? string.Empty).Trim();
            v.ImageUrl = (v.ImageUrl ?? string.Empty).Trim();
            v.CtaText = (v.CtaText ?? string.Empty).Trim();
            v.CtaLink = (v.CtaLink ?? string.Empty).Trim();
            if (new[] { v.Title, v.Subtitle, v.CtaText, v.CtaLink }.Any(s => s.Length > MaxTextLength))
            {
                throw InvalidInput($"Nội dung banner không được vượt quá {MaxTextLength} ký tự");
            }
            if (v.ImageUrl.Length > 2048)
            {
                throw InvalidInput("Đường dẫn ảnh banner quá dài");
            }
            return v;
        }

        private static HomeLayoutSettingDto ValidateHomeLayout(HomeLayoutSettingDto v)
        {
            v.Sections ??= new List<HomeLayoutSectionDto>();
            if (v.Sections.Any(s => string.IsNullOrWhiteSpace(s.Key)))
            {
                throw InvalidInput("Mỗi section phải có 'key'");
            }
            if (v.Sections.Select(s => s.Key).Distinct().Count() != v.Sections.Count)
            {
                throw InvalidInput("Danh sách section bị trùng 'key'");
            }
            return v;
        }

        // ---------- JSON helpers ----------

        private static T ReadOrDefault<T>(Dictionary<string, SystemSetting> byKey, string key) where T : new()
        {
            return byKey.TryGetValue(key, out var setting) && TryParse<T>(setting.ValueJson, out var value) && value != null
                ? value
                : new T();
        }

        private static bool TryParse<T>(string json, out T? value)
        {
            try
            {
                value = JsonSerializer.Deserialize<T>(json, JsonOptions);
                return value != null;
            }
            catch (JsonException)
            {
                value = default;
                return false;
            }
        }

        private static T Deserialize<T>(string key, JsonElement element) where T : class
        {
            if (element.ValueKind != JsonValueKind.Object)
            {
                throw InvalidInput($"Giá trị của '{key}' phải là một object");
            }
            try
            {
                return element.Deserialize<T>(JsonOptions) ?? throw InvalidInput($"Giá trị của '{key}' không hợp lệ");
            }
            catch (JsonException)
            {
                throw InvalidInput($"Giá trị của '{key}' không đúng định dạng");
            }
        }

        private static string Serialize<T>(T value)
        {
            return JsonSerializer.Serialize(value, JsonOptions);
        }

        private static CustomExceptions InvalidInput(string message)
        {
            return new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, message);
        }
    }
}
