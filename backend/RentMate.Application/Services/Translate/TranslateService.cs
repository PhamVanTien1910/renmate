using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Translate
{
    public class TranslateService : ITranslateService
    {
        private static readonly HttpClient Http = new()
        {
            Timeout = TimeSpan.FromSeconds(5),
        };

        private static readonly ConcurrentDictionary<string, string> DynamicCache = new(StringComparer.Ordinal);

        private static readonly Dictionary<string, string> ViToEnDictionary = new(StringComparer.OrdinalIgnoreCase)
        {
            ["phòng trọ"] = "Rental Room",
            ["phòng trọ khép kín"] = "Ensuite Rental Room",
            ["căn hộ"] = "Apartment",
            ["chung cư mini"] = "Mini Apartment",
            ["ở ghép"] = "Roommate",
            ["tìm người ở ghép"] = "Find Roommate",
            ["tiện ích"] = "Amenities",
            ["wifi"] = "High-speed Wifi",
            ["wifi tốc độ cao"] = "High-speed Wifi",
            ["điều hòa"] = "Air Conditioner",
            ["bình nóng lạnh"] = "Water Heater",
            ["máy giặt"] = "Washing Machine",
            ["tủ lạnh"] = "Refrigerator",
            ["chỗ để xe"] = "Parking Space",
            ["chỗ để xe an ninh"] = "Secure Parking",
            ["ban công"] = "Balcony",
            ["ban công view thoáng"] = "Open View Balcony",
            ["bếp nấu ăn riêng"] = "Private Kitchen",
            ["thang máy"] = "Elevator",
            ["khóa vân tay / camera 24/7"] = "Fingerprint Lock / 24/7 Camera",
            ["khóa vân tay"] = "Fingerprint Lock",
            ["camera an ninh"] = "Security Camera",
            ["đang có sẵn"] = "Available",
            ["đã thuê"] = "Rented",
            ["bảo trì"] = "Maintenance",
            ["chờ duyệt"] = "Pending Approval",
            ["giá thuê"] = "Rent Price",
            ["diện tích"] = "Area",
            ["địa chỉ"] = "Address",
            ["quận"] = "District",
            ["thành phố"] = "City",
            ["đà nẵng"] = "Da Nang",
            ["hà nội"] = "Ha Noi",
            ["hồ chí minh"] = "Ho Chi Minh City",
            ["hải châu"] = "Hai Chau",
            ["ngũ hành sơn"] = "Ngu Hanh Son",
            ["sơn trà"] = "Son Tra",
            ["thanh khê"] = "Thanh Khe",
            ["liên chiểu"] = "Lien Chieu",
            ["cẩm lệ"] = "Cam Le",
            ["hòa vang"] = "Hoa Vang"
        };

        private static readonly Dictionary<string, string> EnToViDictionary = new(StringComparer.OrdinalIgnoreCase);

        static TranslateService()
        {
            Http.DefaultRequestHeaders.UserAgent.ParseAdd("RentMate/1.0");
            foreach (var kv in ViToEnDictionary)
            {
                if (!EnToViDictionary.ContainsKey(kv.Value))
                {
                    EnToViDictionary[kv.Value] = kv.Key;
                }
            }
        }

        public async Task<ApiResponse<TranslateResultDto>> TranslateBatchAsync(TranslateRequestDto dto)
        {
            var texts = dto.Texts ?? new List<string>();
            var from = (dto.From ?? "vi").Trim().ToLowerInvariant();
            var to = (dto.To ?? "en").Trim().ToLowerInvariant();

            if (from == to || texts.Count == 0)
            {
                return ApiResponse<TranslateResultDto>.Ok(new TranslateResultDto { Translations = texts });
            }

            var results = new string[texts.Count];
            var pendingIndices = new List<int>();
            var isViToEn = from == "vi" && to == "en";
            var isEnToVi = from == "en" && to == "vi";

            for (var i = 0; i < texts.Count; i++)
            {
                var raw = texts[i];
                if (string.IsNullOrWhiteSpace(raw))
                {
                    results[i] = raw ?? string.Empty;
                    continue;
                }

                var trimmed = raw.Trim();
                if (isViToEn && ViToEnDictionary.TryGetValue(trimmed, out var enVal))
                {
                    results[i] = enVal;
                    continue;
                }
                if (isEnToVi && EnToViDictionary.TryGetValue(trimmed, out var viVal))
                {
                    results[i] = viVal;
                    continue;
                }

                var cacheKey = $"{from}->{to}:{trimmed}";
                if (DynamicCache.TryGetValue(cacheKey, out var cached))
                {
                    results[i] = cached;
                    continue;
                }

                results[i] = trimmed;
                pendingIndices.Add(i);
            }

            if (pendingIndices.Count > 0)
            {
                using var gate = new SemaphoreSlim(6);
                var tasks = new List<Task>(pendingIndices.Count);
                foreach (var index in pendingIndices)
                {
                    var source = results[index];
                    tasks.Add(Task.Run(async () =>
                    {
                        await gate.WaitAsync();
                        try
                        {
                            var translated = await TranslateOnlineAsync(source, from, to);
                            if (!string.IsNullOrWhiteSpace(translated))
                            {
                                results[index] = translated;
                                DynamicCache[$"{from}->{to}:{source}"] = translated;
                            }
                        }
                        finally
                        {
                            gate.Release();
                        }
                    }));
                }

                await Task.WhenAll(tasks);
            }

            return ApiResponse<TranslateResultDto>.Ok(new TranslateResultDto
            {
                Translations = new List<string>(results)
            });
        }

        private static async Task<string?> TranslateOnlineAsync(string text, string from, string to)
        {
            try
            {
                var url =
                    $"https://translate.googleapis.com/translate_a/single?client=gtx&sl={Uri.EscapeDataString(from)}&tl={Uri.EscapeDataString(to)}&dt=t&q={Uri.EscapeDataString(text)}";
                using var response = await Http.GetAsync(url);
                if (!response.IsSuccessStatusCode) return null;

                var payload = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(payload);
                if (doc.RootElement.ValueKind != JsonValueKind.Array || doc.RootElement.GetArrayLength() == 0)
                {
                    return null;
                }

                var segments = doc.RootElement[0];
                if (segments.ValueKind != JsonValueKind.Array) return null;

                var sb = new StringBuilder();
                foreach (var seg in segments.EnumerateArray())
                {
                    if (seg.ValueKind == JsonValueKind.Array && seg.GetArrayLength() > 0 && seg[0].ValueKind == JsonValueKind.String)
                    {
                        sb.Append(seg[0].GetString());
                    }
                }

                var translated = sb.ToString().Trim();
                return string.IsNullOrEmpty(translated) ? null : translated;
            }
            catch
            {
                return null;
            }
        }
    }
}
