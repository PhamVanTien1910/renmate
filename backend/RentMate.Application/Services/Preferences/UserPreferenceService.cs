using RentMate.Application.Dtos;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications.Preferences;

namespace RentMate.Application.Services.Preferences
{
    public class UserPreferenceService : IUserPreferenceService
    {
        private const string DefaultPreferenceCity = "Hồ Chí Minh";

        private readonly IUnitOfWork _unitOfWork;
        private readonly IUserPreferenceRepository _preferenceRepository;
        private readonly IUserPreferenceDistrictRepository _districtRepository;
        private readonly IUserPreferenceAmenityRepository _amenityRepository;
        private readonly ICurrentUserService _currentUserService;

        public UserPreferenceService(
            IUnitOfWork unitOfWork,
            IUserPreferenceRepository preferenceRepository,
            IUserPreferenceDistrictRepository districtRepository,
            IUserPreferenceAmenityRepository amenityRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _preferenceRepository = preferenceRepository;
            _districtRepository = districtRepository;
            _amenityRepository = amenityRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<UserPreferenceDto>> GetPreferenceAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var pref = await _preferenceRepository.FristOrDefaultAsync(new UserPreferenceByUserSpecification(userId));

            if (pref == null)
            {
                return ApiResponse<UserPreferenceDto>.Ok(new UserPreferenceDto());
            }

            var districts = (await _districtRepository.ToListAsync(new UserPreferenceDistrictByPreferenceSpecification(pref.Id)))
                .Select(d => d.District)
                .ToList();
            var amenities = await _amenityRepository.GetWithAmenityAsync(new UserPreferenceAmenityByPreferenceSpecification(pref.Id));

            var dto = new UserPreferenceDto
            {
                Id = pref.Id,
                Budget_min = pref.BudgetMin,
                Budget_max = pref.BudgetMax,
                Preferred_districts = districts,
                Room_type = pref.RoomType?.ToString(),
                Preferred_amenities = amenities.Where(a => !a.IsMustHave).Select(a => a.Amenity.Name).ToList(),
                Must_have_amenities = amenities.Where(a => a.IsMustHave).Select(a => a.Amenity.Name).ToList(),
                Preferred_lease_months = pref.PreferredLeaseMonths,
                Move_in_date_min = pref.MoveInDateMin?.ToString("yyyy-MM-dd"),
                Move_in_date_max = pref.MoveInDateMax?.ToString("yyyy-MM-dd"),
                Max_distance_km = pref.MaxDistanceKm,
                Transport_nearby = pref.TransportNearby,
                Pet_friendly = pref.PetFriendly,
                Preferred_gender = pref.PreferredGender,
                Preferred_roommate_age_min = pref.PreferredRoommateAgeMin,
                Preferred_roommate_age_max = pref.PreferredRoommateAgeMax,
                Lifestyle_match_weight = pref.LifestyleMatchWeight,
                Safety_priority = pref.SafetyPriority
            };

            return ApiResponse<UserPreferenceDto>.Ok(dto);
        }

        public async Task<ApiResponse<UserPreferenceDto>> UpsertPreferenceAsync(UserPreferenceDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var pref = await _preferenceRepository.FristOrDefaultAsync(new UserPreferenceByUserSpecification(userId));
            if (pref == null)
            {
                pref = new UserPreference { Id = Guid.NewGuid(), UserId = userId };
                ApplyPreference(pref, dto);
                await _preferenceRepository.AddAsync(pref);
            }
            else
            {
                ApplyPreference(pref, dto);
                _preferenceRepository.Update(pref);
            }

            if (dto.Preferred_districts != null)
            {
                await SyncDistrictsAsync(pref.Id, dto.Preferred_districts);
            }

            await _unitOfWork.SaveChangesAsync();
            return await GetPreferenceAsync();
        }

        private static void ApplyPreference(UserPreference pref, UserPreferenceDto dto)
        {
            pref.BudgetMin = dto.Budget_min;
            pref.BudgetMax = dto.Budget_max;
            pref.MaxDistanceKm = dto.Max_distance_km;
            pref.TransportNearby = dto.Transport_nearby ?? false;
            pref.PetFriendly = dto.Pet_friendly ?? false;
            pref.PreferredGender = dto.Preferred_gender;
            pref.PreferredRoommateAgeMin = dto.Preferred_roommate_age_min;
            pref.PreferredRoommateAgeMax = dto.Preferred_roommate_age_max;
            pref.LifestyleMatchWeight = dto.Lifestyle_match_weight ?? 0.7m;
            pref.SafetyPriority = dto.Safety_priority ?? 1;
            pref.PreferredLeaseMonths = dto.Preferred_lease_months;

            if (!string.IsNullOrWhiteSpace(dto.Room_type) && Enum.TryParse<RoomTypeEnum>(dto.Room_type, true, out var roomType))
            {
                pref.RoomType = roomType;
            }
            else if (dto.Room_type == "OFF" || dto.Room_type == "NONE" || dto.Room_type == "")
            {
                pref.RoomType = null;
            }
            if (DateTime.TryParse(dto.Move_in_date_min, out var dmin))
            {
                pref.MoveInDateMin = dmin;
            }
            if (DateTime.TryParse(dto.Move_in_date_max, out var dmax))
            {
                pref.MoveInDateMax = dmax;
            }
        }

        private async Task SyncDistrictsAsync(Guid preferenceId, IEnumerable<string> districts)
        {
            var current = await _districtRepository.ToListAsync(new UserPreferenceDistrictByPreferenceSpecification(preferenceId));
            foreach (var item in current)
            {
                _districtRepository.Delete(item);
            }

            foreach (var district in districts)
            {
                await _districtRepository.AddAsync(new UserPreferenceDistrict
                {
                    Id = Guid.NewGuid(),
                    PreferenceId = preferenceId,
                    City = DefaultPreferenceCity,
                    District = district
                });
            }
        }
    }
}
