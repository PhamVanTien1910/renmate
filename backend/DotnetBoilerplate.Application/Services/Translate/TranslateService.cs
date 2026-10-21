using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Translate
{
    public class TranslateService : ITranslateService
    {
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
            foreach (var kv in ViToEnDictionary)
            {
                if (!EnToViDictionary.ContainsKey(kv.Value))
                {
                    EnToViDictionary[kv.Value] = kv.Key;
                }
            }
        }

        public Task<ApiResponse<TranslateResultDto>> TranslateBatchAsync(TranslateRequestDto dto)
        {
            var results = new List<string>();
            var isViToEn = string.Equals(dto.From, "vi", StringComparison.OrdinalIgnoreCase) &&
                           string.Equals(dto.To, "en", StringComparison.OrdinalIgnoreCase);
            var isEnToVi = string.Equals(dto.From, "en", StringComparison.OrdinalIgnoreCase) &&
                           string.Equals(dto.To, "vi", StringComparison.OrdinalIgnoreCase);

            foreach (var text in dto.Texts)
            {
                if (string.IsNullOrWhiteSpace(text))
                {
                    results.Add(text ?? string.Empty);
                    continue;
                }

                var trimmed = text.Trim();
                if (isViToEn && ViToEnDictionary.TryGetValue(trimmed, out var enVal))
                {
                    results.Add(enVal);
                }
                else if (isEnToVi && EnToViDictionary.TryGetValue(trimmed, out var viVal))
                {
                    results.Add(viVal);
                }
                else
                {
                    // Fallback to original text
                    results.Add(trimmed);
                }
            }

            return Task.FromResult(ApiResponse<TranslateResultDto>.Ok(new TranslateResultDto
            {
                Translations = results
            }));
        }
    }
}
