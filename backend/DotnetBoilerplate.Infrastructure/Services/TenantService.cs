using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Tenant;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Infrastructure.Services
{
    public class TenantService : ITenantService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public TenantService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        // Helper to get active user ID or fallback to demo tenant for seamless frontend dev experience
        private Guid GetEffectiveUserId()
        {
            return _currentUserService.CurrentUserId ?? DatabaseSeeder.DemoTenantId;
        }

        // ==================== 1. ROOMS & RENTALS ====================

        public async Task<ApiResponse<List<PublicRoomItemDto>>> GetRoomsAsync(RoomFilterDto filter)
        {
            var query = _context.Rooms
                .AsNoTracking()
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .Where(r => r.Status == RoomStatusEnum.AVAILABLE);

            if (!string.IsNullOrWhiteSpace(filter.RoomType))
            {
                var rtStr = filter.RoomType.Trim().ToUpperInvariant();
                if (rtStr == "SINGLE" || rtStr == "PRIVATE")
                    query = query.Where(r => r.RoomType == RoomTypeEnum.PRIVATE);
                else if (rtStr == "SHARED")
                    query = query.Where(r => r.RoomType == RoomTypeEnum.SHARED);
                else if (rtStr == "STUDIO")
                    query = query.Where(r => r.RoomType == RoomTypeEnum.STUDIO);
                else if (rtStr == "APARTMENT")
                    query = query.Where(r => r.RoomType == RoomTypeEnum.APARTMENT);
                else if (Enum.TryParse<RoomTypeEnum>(filter.RoomType, true, out var roomType))
                    query = query.Where(r => r.RoomType == roomType);
            }

            if (filter.MinPrice.HasValue)
            {
                query = query.Where(r => r.Price >= filter.MinPrice.Value);
            }

            if (filter.MaxPrice.HasValue)
            {
                query = query.Where(r => r.Price <= filter.MaxPrice.Value);
            }

            if (!string.IsNullOrWhiteSpace(filter.District))
            {
                query = query.Where(r => r.Rental.Location.District.ToLower().Contains(filter.District.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.City))
            {
                query = query.Where(r => r.Rental.Location.City.ToLower().Contains(filter.City.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var s = filter.Search.ToLower();
                query = query.Where(r => r.Title.ToLower().Contains(s)
                                      || r.RoomName.ToLower().Contains(s)
                                      || (r.Description != null && r.Description.ToLower().Contains(s))
                                      || r.Rental.Location.Address.ToLower().Contains(s));
            }

            // Sorting
            query = filter.Sort?.ToLower() switch
            {
                "price_asc" => query.OrderBy(r => r.Price),
                "price_desc" => query.OrderByDescending(r => r.Price),
                "recommended" => query.OrderByDescending(r => r.SearchCount).ThenByDescending(r => r.CreatedAt),
                _ => query.OrderByDescending(r => r.CreatedAt)
            };

            var total = await query.CountAsync();
            var page = Math.Max(1, filter.Page);
            var limit = Math.Max(1, filter.Limit);
            var pages = (int)Math.Ceiling(total / (double)limit);

            var rooms = await query
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = rooms.Select(r => MapToPublicRoomItemDto(r)).ToList();

            var meta = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = total,
                Pages = pages
            };

            return ApiResponse<List<PublicRoomItemDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<RoomDetailDto>> GetRoomByIdAsync(Guid roomId)
        {
            var room = await _context.Rooms
                .AsNoTracking()
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Owner)
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .FirstOrDefaultAsync(r => r.Id == roomId);

            if (room == null)
            {
                return ApiResponse<RoomDetailDto>.Fail("Không tìm thấy thông tin phòng trọ");
            }

            var baseDto = MapToPublicRoomItemDto(room);
            var detailDto = new RoomDetailDto
            {
                Id = baseDto.Id,
                RoomName = baseDto.RoomName,
                Title = baseDto.Title,
                Description = baseDto.Description,
                RoomType = baseDto.RoomType,
                Price = baseDto.Price,
                Area = baseDto.Area,
                MaxPeople = baseDto.MaxPeople,
                Status = baseDto.Status,
                Available = baseDto.Available,
                SearchCount = baseDto.SearchCount,
                CreatedAt = baseDto.CreatedAt,
                RentalId = baseDto.RentalId,
                RentalTitle = baseDto.RentalTitle,
                Address = baseDto.Address,
                District = baseDto.District,
                City = baseDto.City,
                Latitude = baseDto.Latitude,
                Longitude = baseDto.Longitude,
                Images = baseDto.Images,
                Amenities = baseDto.Amenities,
                Landlord = room.Rental.Owner != null ? new LandlordBriefDto
                {
                    Id = room.Rental.Owner.Id,
                    FullName = room.Rental.Owner.FullName,
                    Phone = room.Rental.Owner.Phone,
                    Email = room.Rental.Owner.Email,
                    AvatarUrl = room.Rental.Owner.AvatarUrl,
                    IsVip = room.Rental.Owner.IsVip
                } : null,
                AmenityList = room.Amenities.Select(a => new AmenityItemDto
                {
                    Id = a.AmenityId,
                    Name = a.Amenity.Name,
                    Icon = a.Amenity.Icon
                }).ToList()
            };

            return ApiResponse<RoomDetailDto>.Ok(detailDto);
        }

        public async Task<ApiResponse<List<AmenityItemDto>>> GetAmenitiesAsync()
        {
            var amenities = await _context.Amenities
                .AsNoTracking()
                .OrderBy(a => a.Name)
                .Select(a => new AmenityItemDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    Icon = a.Icon
                })
                .ToListAsync();

            return ApiResponse<List<AmenityItemDto>>.Ok(amenities);
        }

        public Task<ApiResponse<List<RoomTypeOptionDto>>> GetRoomTypesAsync()
        {
            var list = new List<RoomTypeOptionDto>
            {
                new RoomTypeOptionDto { Value = "single", Label = "Phòng riêng" },
                new RoomTypeOptionDto { Value = "shared", Label = "Phòng ghép" },
                new RoomTypeOptionDto { Value = "studio", Label = "Studio" },
                new RoomTypeOptionDto { Value = "apartment", Label = "Căn hộ" }
            };
            return Task.FromResult(ApiResponse<List<RoomTypeOptionDto>>.Ok(list));
        }

        public Task<ApiResponse<object>> GetSiteConfigAsync()
        {
            var config = new
            {
                siteName = "RentMate / RentMate",
                tagline = "Nền tảng tìm phòng trọ & bạn cùng phòng thông minh",
                supportEmail = "support@rentmate.vn",
                supportPhone = "1900 6868",
                version = "2.0.0"
            };
            return Task.FromResult(ApiResponse<object>.Ok(config));
        }

        public async Task<ApiResponse<List<PublicRentalDto>>> GetRentalsAsync(RentalFilterDto filter)
        {
            var query = _context.Rentals
                .AsNoTracking()
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Images)
                .Include(r => r.Owner)
                .Where(r => r.Status == RentalStatusEnum.AVAILABLE);

            if (!string.IsNullOrWhiteSpace(filter.District))
            {
                query = query.Where(r => r.Location.District.ToLower().Contains(filter.District.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.City))
            {
                query = query.Where(r => r.Location.City.ToLower().Contains(filter.City.ToLower()));
            }

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var s = filter.Search.ToLower();
                query = query.Where(r => r.Title.ToLower().Contains(s) || r.Location.Address.ToLower().Contains(s));
            }

            query = filter.Sort?.ToLower() switch
            {
                "newest" => query.OrderByDescending(r => r.CreatedAt),
                _ => query.OrderByDescending(r => r.CreatedAt)
            };

            var total = await query.CountAsync();
            var page = Math.Max(1, filter.Page);
            var limit = Math.Max(1, filter.Limit);
            var pages = (int)Math.Ceiling(total / (double)limit);

            var rentals = await query
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = rentals.Select(r => new PublicRentalDto
            {
                Id = r.Id,
                Title = r.Title,
                Summary = r.Summary,
                Description = r.Description,
                PropertyType = r.PropertyType.ToString(),
                AvailableRooms = r.AvailableRooms,
                Status = r.Status.ToString(),
                Address = r.Location?.Address,
                District = r.Location?.District,
                City = r.Location?.City,
                Latitude = r.Location?.Latitude,
                Longitude = r.Location?.Longitude,
                Images = r.Images.OrderBy(i => i.DisplayOrder).Select(i => i.ImageUrl).ToList(),
                Landlord = r.Owner != null ? new LandlordBriefDto
                {
                    Id = r.Owner.Id,
                    FullName = r.Owner.FullName,
                    Phone = r.Owner.Phone,
                    Email = r.Owner.Email,
                    AvatarUrl = r.Owner.AvatarUrl,
                    IsVip = r.Owner.IsVip
                } : null,
                Rooms = r.Rooms.Select(rm => MapToPublicRoomItemDto(rm)).ToList(),
                CreatedAt = r.CreatedAt
            }).ToList();

            var meta = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = total,
                Pages = pages
            };

            return ApiResponse<List<PublicRentalDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<PublicRentalDto>> GetRentalByIdAsync(Guid rentalId)
        {
            var r = await _context.Rentals
                .AsNoTracking()
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Amenities)
                        .ThenInclude(ra => ra.Amenity)
                .Include(r => r.Owner)
                .FirstOrDefaultAsync(r => r.Id == rentalId);

            if (r == null)
            {
                return ApiResponse<PublicRentalDto>.Fail("Không tìm thấy khu trọ");
            }

            var dto = new PublicRentalDto
            {
                Id = r.Id,
                Title = r.Title,
                Summary = r.Summary,
                Description = r.Description,
                PropertyType = r.PropertyType.ToString(),
                AvailableRooms = r.AvailableRooms,
                Status = r.Status.ToString(),
                Address = r.Location?.Address,
                District = r.Location?.District,
                City = r.Location?.City,
                Latitude = r.Location?.Latitude,
                Longitude = r.Location?.Longitude,
                Images = r.Images.OrderBy(i => i.DisplayOrder).Select(i => i.ImageUrl).ToList(),
                Landlord = r.Owner != null ? new LandlordBriefDto
                {
                    Id = r.Owner.Id,
                    FullName = r.Owner.FullName,
                    Phone = r.Owner.Phone,
                    Email = r.Owner.Email,
                    AvatarUrl = r.Owner.AvatarUrl,
                    IsVip = r.Owner.IsVip
                } : null,
                Rooms = r.Rooms.Select(rm => MapToPublicRoomItemDto(rm)).ToList(),
                CreatedAt = r.CreatedAt
            };

            return ApiResponse<PublicRentalDto>.Ok(dto);
        }

        public async Task<ApiResponse<LandlordBriefDto>> GetLandlordProfileAsync(Guid userId)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null)
            {
                return ApiResponse<LandlordBriefDto>.Fail("Không tìm thấy người dùng");
            }

            var dto = new LandlordBriefDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Phone = user.Phone,
                Email = user.Email,
                AvatarUrl = user.AvatarUrl,
                IsVip = user.IsVip
            };
            return ApiResponse<LandlordBriefDto>.Ok(dto);
        }

        // ==================== 2. FAVORITES & INTERACTIONS ====================

        public async Task<ApiResponse<List<FavoriteItemDto>>> GetMyFavoritesAsync()
        {
            var userId = GetEffectiveUserId();
            var favorites = await _context.FavoriteRooms
                .AsNoTracking()
                .Include(f => f.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Location)
                .Include(f => f.Room)
                    .ThenInclude(r => r.Images)
                .Where(f => f.UserId == userId)
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();

            var dtos = favorites.Select(f => new FavoriteItemDto
            {
                Id = f.RoomId,
                Title = f.Room?.Title ?? "",
                RoomName = f.Room?.RoomName,
                Price = f.Room?.Price ?? 0,
                Area = f.Room?.SizeM2,
                Address = f.Room?.Rental?.Location?.Address ?? "",
                Images = f.Room?.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).ToList() ?? new List<string>(),
                Location = f.Room?.Rental?.Location != null ? new LocationBriefDto
                {
                    District = f.Room.Rental.Location.District,
                    City = f.Room.Rental.Location.City
                } : null,
                Status = f.Room?.Status.ToString() ?? "AVAILABLE",
                Available = f.Room?.Status == RoomStatusEnum.AVAILABLE
            }).ToList();

            return ApiResponse<List<FavoriteItemDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<List<string>>> GetFavoriteIdsAsync()
        {
            var userId = GetEffectiveUserId();
            var ids = await _context.FavoriteRooms
                .AsNoTracking()
                .Where(f => f.UserId == userId)
                .Select(f => f.RoomId.ToString())
                .ToListAsync();

            return ApiResponse<List<string>>.Ok(ids);
        }

        public async Task<ApiResponse<object>> AddFavoriteAsync(Guid roomId)
        {
            var userId = GetEffectiveUserId();
            var exists = await _context.FavoriteRooms.AnyAsync(f => f.UserId == userId && f.RoomId == roomId);
            if (!exists)
            {
                await _context.FavoriteRooms.AddAsync(new FavoriteRoom
                {
                    UserId = userId,
                    RoomId = roomId,
                    CreatedAt = DateTime.UtcNow
                });
                await _context.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new { roomId = roomId.ToString() });
        }

        public async Task<ApiResponse<object>> RemoveFavoriteAsync(Guid roomId)
        {
            var userId = GetEffectiveUserId();
            var item = await _context.FavoriteRooms.FirstOrDefaultAsync(f => f.UserId == userId && f.RoomId == roomId);
            if (item != null)
            {
                _context.FavoriteRooms.Remove(item);
                await _context.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new { roomId = roomId.ToString() });
        }

        public async Task<ApiResponse<object>> RecordInteractionAsync(InteractionDto dto)
        {
            var room = await _context.Rooms.FindAsync(dto.RoomId);
            if (room != null)
            {
                room.SearchCount += 1;
            }

            var userId = _currentUserService.CurrentUserId;
            if (userId.HasValue)
            {
                await _context.UserRoomInteractions.AddAsync(new UserRoomInteraction
                {
                    Id = Guid.NewGuid(),
                    UserId = userId.Value,
                    RoomId = dto.RoomId,
                    InteractionType = dto.InteractionType ?? "view",
                    CreatedAt = DateTime.UtcNow
                });
            }

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { recorded = true });
        }

        // ==================== 3. LIFESTYLE & PREFERENCES ====================

        public async Task<ApiResponse<LifestyleProfileDto>> GetLifestyleAsync()
        {
            var userId = GetEffectiveUserId();
            var p = await _context.LifestyleProfiles
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.UserId == userId);

            var interests = await _context.UserInterests
                .AsNoTracking()
                .Where(ui => ui.UserId == userId)
                .Include(ui => ui.Interest)
                .Select(ui => ui.Interest.Name)
                .ToListAsync();

            var languages = await _context.UserLanguages
                .AsNoTracking()
                .Where(ul => ul.UserId == userId)
                .Include(ul => ul.Language)
                .Select(ul => ul.Language.Code)
                .ToListAsync();

            if (p == null)
            {
                return ApiResponse<LifestyleProfileDto>.Ok(new LifestyleProfileDto
                {
                    Interests = interests,
                    Languages = languages
                });
            }

            var dto = new LifestyleProfileDto
            {
                Id = p.Id,
                Smoking = p.Smoking,
                Drinking = p.Drinking,
                Pets_allowed = p.PetsAllowed,
                Sleep_schedule = p.SleepSchedule,
                PersonalityType = p.PersonalityType,
                Cleanliness = p.Cleanliness,
                Noise_tolerance = p.NoiseTolerance,
                Guest_frequency = p.GuestFrequency,
                Cooking_frequency = p.CookingFrequency,
                Work_from_home = p.WorkFromHome,
                Wake_time = p.WakeTime,
                Bedtime = p.Bedtime,
                Social_level = p.SocialLevel,
                Occupation_type = p.OccupationType,
                Interests = interests,
                Languages = languages,
                Preferred_lease_months = p.PreferredLeaseMonths,
                Move_in_date = p.MoveInDate?.ToString("yyyy-MM-dd"),
                Temperature_preference = p.TemperaturePreference,
                Quiet_hours_preference = p.QuietHoursPreference,
                Deal_breakers = p.DealBreakers
            };

            return ApiResponse<LifestyleProfileDto>.Ok(dto);
        }

        public async Task<ApiResponse<LifestyleProfileDto>> UpsertLifestyleAsync(LifestyleProfileDto dto)
        {
            var userId = GetEffectiveUserId();
            var p = await _context.LifestyleProfiles.FirstOrDefaultAsync(l => l.UserId == userId);
            if (p == null)
            {
                p = new LifestyleProfile { Id = Guid.NewGuid(), UserId = userId };
                await _context.LifestyleProfiles.AddAsync(p);
            }

            p.Smoking = dto.Smoking;
            p.Drinking = dto.Drinking;
            p.PetsAllowed = dto.Pets_allowed;
            p.SleepSchedule = dto.Sleep_schedule;
            p.PersonalityType = dto.PersonalityType;
            p.Cleanliness = dto.Cleanliness;
            p.NoiseTolerance = dto.Noise_tolerance;
            p.GuestFrequency = dto.Guest_frequency;
            p.CookingFrequency = dto.Cooking_frequency;
            p.WorkFromHome = dto.Work_from_home;
            p.WakeTime = dto.Wake_time;
            p.Bedtime = dto.Bedtime;
            p.SocialLevel = dto.Social_level;
            p.OccupationType = dto.Occupation_type;
            p.PreferredLeaseMonths = dto.Preferred_lease_months;
            p.TemperaturePreference = dto.Temperature_preference;
            p.QuietHoursPreference = dto.Quiet_hours_preference;
            p.DealBreakers = dto.Deal_breakers;
            if (DateTime.TryParse(dto.Move_in_date, out var mid))
            {
                p.MoveInDate = mid;
            }

            // Sync interests
            if (dto.Interests != null)
            {
                var currentUi = await _context.UserInterests.Where(ui => ui.UserId == userId).ToListAsync();
                _context.UserInterests.RemoveRange(currentUi);

                foreach (var name in dto.Interests)
                {
                    var interest = await _context.Interests.FirstOrDefaultAsync(i => i.Name == name);
                    if (interest == null)
                    {
                        interest = new Interest { Id = Guid.NewGuid(), Name = name };
                        await _context.Interests.AddAsync(interest);
                    }
                    await _context.UserInterests.AddAsync(new UserInterest { UserId = userId, InterestId = interest.Id });
                }
            }

            await _context.SaveChangesAsync();
            return await GetLifestyleAsync();
        }

        public async Task<ApiResponse<UserPreferenceDto>> GetPreferenceAsync()
        {
            var userId = GetEffectiveUserId();
            var pref = await _context.UserPreferences.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == userId);

            if (pref == null)
            {
                return ApiResponse<UserPreferenceDto>.Ok(new UserPreferenceDto());
            }

            var districts = await _context.UserPreferenceDistricts
                .AsNoTracking()
                .Where(d => d.PreferenceId == pref.Id)
                .Select(d => d.District)
                .ToListAsync();

            var amenities = await _context.UserPreferenceAmenities
                .AsNoTracking()
                .Where(a => a.PreferenceId == pref.Id)
                .Include(a => a.Amenity)
                .ToListAsync();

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
            var userId = GetEffectiveUserId();
            var pref = await _context.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId);
            if (pref == null)
            {
                pref = new UserPreference { Id = Guid.NewGuid(), UserId = userId };
                await _context.UserPreferences.AddAsync(pref);
            }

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

            if (Enum.TryParse<RoomTypeEnum>(dto.Room_type, true, out var rt))
            {
                pref.RoomType = rt;
            }

            if (DateTime.TryParse(dto.Move_in_date_min, out var dmin))
            {
                pref.MoveInDateMin = dmin;
            }
            if (DateTime.TryParse(dto.Move_in_date_max, out var dmax))
            {
                pref.MoveInDateMax = dmax;
            }

            // Sync districts
            if (dto.Preferred_districts != null)
            {
                var curDistricts = await _context.UserPreferenceDistricts.Where(d => d.PreferenceId == pref.Id).ToListAsync();
                _context.UserPreferenceDistricts.RemoveRange(curDistricts);

                foreach (var district in dto.Preferred_districts)
                {
                    await _context.UserPreferenceDistricts.AddAsync(new UserPreferenceDistrict
                    {
                        Id = Guid.NewGuid(),
                        PreferenceId = pref.Id,
                        City = "Hồ Chí Minh",
                        District = district
                    });
                }
            }

            await _context.SaveChangesAsync();
            return await GetPreferenceAsync();
        }

        // ==================== 4. ROOMMATE MATCHING ====================

        public async Task<ApiResponse<List<RoommateSuggestionDto>>> GetRoommateSuggestionsAsync(int limit)
        {
            var userId = GetEffectiveUserId();
            var otherUsers = await _context.Users
                .AsNoTracking()
                .Include(u => u.LifestyleProfile)
                .Where(u => u.Id != userId && u.Role == UserRoleEnum.TENANT && u.Status == UserStatusEnum.ACTIVE)
                .Take(Math.Max(1, limit))
                .ToListAsync();

            var currentProfile = await _context.LifestyleProfiles.AsNoTracking().FirstOrDefaultAsync(l => l.UserId == userId);

            var suggestions = otherUsers.Select(u =>
            {
                var score = CalculateCompatibility(currentProfile, u.LifestyleProfile);
                var highlights = new List<string>();
                if (currentProfile != null && u.LifestyleProfile != null)
                {
                    if (currentProfile.Smoking == u.LifestyleProfile.Smoking) highlights.Add("Cùng thói quen không hút thuốc");
                    if (currentProfile.PetsAllowed == u.LifestyleProfile.PetsAllowed) highlights.Add("Đồng thuận về nuôi thú cưng");
                    if (currentProfile.Cleanliness == u.LifestyleProfile.Cleanliness) highlights.Add("Mức độ giữ gìn vệ sinh tương đồng");
                }
                if (!highlights.Any()) highlights.Add("Phong cách sống hài hòa");

                return new RoommateSuggestionDto
                {
                    Id = u.Id,
                    FullName = u.FullName,
                    AvatarUrl = u.AvatarUrl,
                    Gender = u.Gender,
                    Age = u.BirthYear.HasValue ? DateTime.UtcNow.Year - u.BirthYear.Value : null,
                    Occupation = u.LifestyleProfile?.OccupationType ?? "Sinh viên / Người đi làm",
                    CompatibilityScore = score,
                    MatchHighlights = highlights,
                    Lifestyle = u.LifestyleProfile != null ? new LifestyleProfileDto
                    {
                        Smoking = u.LifestyleProfile.Smoking,
                        Drinking = u.LifestyleProfile.Drinking,
                        Pets_allowed = u.LifestyleProfile.PetsAllowed,
                        Sleep_schedule = u.LifestyleProfile.SleepSchedule,
                        Cleanliness = u.LifestyleProfile.Cleanliness,
                        Occupation_type = u.LifestyleProfile.OccupationType
                    } : null
                };
            }).OrderByDescending(s => s.CompatibilityScore).ToList();

            return ApiResponse<List<RoommateSuggestionDto>>.Ok(suggestions);
        }

        public async Task<ApiResponse<List<RoommateMatchDto>>> GetRoommateMatchesAsync()
        {
            var userId = GetEffectiveUserId();
            var matches = await _context.RoommateMatches
                .AsNoTracking()
                .Include(m => m.Requester)
                .Include(m => m.Target)
                .Where(m => m.RequesterId == userId || m.TargetId == userId)
                .OrderByDescending(m => m.CreatedAt)
                .ToListAsync();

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
            var userId = GetEffectiveUserId();
            if (targetId == Guid.Empty)
            {
                var other = await _context.Users.FirstOrDefaultAsync(u => u.Id != userId);
                targetId = other?.Id ?? Guid.NewGuid();
            }

            var exists = await _context.RoommateMatches.FirstOrDefaultAsync(m =>
                (m.RequesterId == userId && m.TargetId == targetId) ||
                (m.RequesterId == targetId && m.TargetId == userId));

            if (exists != null)
            {
                return ApiResponse<object>.Ok(new { matchId = exists.Id, status = exists.Status.ToString() }, "Yêu cầu đã tồn tại");
            }

            var match = new RoommateMatch
            {
                Id = Guid.NewGuid(),
                RequesterId = userId,
                TargetId = targetId,
                Status = MatchStatusEnum.PENDING,
                CompatibilityScore = 85.0m,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _context.RoommateMatches.AddAsync(match);

            // Add notification to target
            var sender = await _context.Users.FindAsync(userId);
            await _context.Notifications.AddAsync(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = targetId,
                Title = "Lời mời ghép phòng mới",
                Body = $"{sender?.FullName ?? "Một người dùng"} vừa gửi lời mời kết nối ở ghép với bạn.",
                Type = "ROOMMATE_REQUEST",
                Status = "UNREAD",
                RelatedEntityType = "ROOMMATE_MATCH",
                RelatedEntityId = match.Id,
                CreatedAt = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { matchId = match.Id, status = "PENDING" }, "Gửi lời mời ghép phòng thành công");
        }

        public async Task<ApiResponse<object>> UpdateRoommateMatchStatusAsync(Guid matchId, string status)
        {
            var match = await _context.RoommateMatches.FindAsync(matchId);
            if (match == null)
            {
                return ApiResponse<object>.Fail("Không tìm thấy yêu cầu ghép phòng");
            }

            if (Enum.TryParse<MatchStatusEnum>(status, true, out var matchStatus))
            {
                match.Status = matchStatus;
                match.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
                return ApiResponse<object>.Ok(new { matchId = match.Id, status = match.Status.ToString() }, "Cập nhật trạng thái thành công");
            }

            return ApiResponse<object>.Fail("Trạng thái không hợp lệ");
        }

        public async Task<ApiResponse<RoommateSuggestionDto>> GetRoommateProfileAsync(Guid userId)
        {
            var user = userId != Guid.Empty
                ? await _context.Users
                    .AsNoTracking()
                    .Include(u => u.LifestyleProfile)
                    .Include(u => u.Preference)
                    .FirstOrDefaultAsync(u => u.Id == userId)
                : null;

            if (user == null)
            {
                var current = GetEffectiveUserId();
                user = await _context.Users
                    .AsNoTracking()
                    .Include(u => u.LifestyleProfile)
                    .Include(u => u.Preference)
                    .FirstOrDefaultAsync(u => u.Id != current)
                    ?? await _context.Users
                    .AsNoTracking()
                    .Include(u => u.LifestyleProfile)
                    .Include(u => u.Preference)
                    .FirstOrDefaultAsync();
            }

            if (user == null)
            {
                return ApiResponse<RoommateSuggestionDto>.Fail("Không tìm thấy hồ sơ người dùng");
            }

            var currentUserId = GetEffectiveUserId();
            var myProfile = await _context.LifestyleProfiles.AsNoTracking().FirstOrDefaultAsync(l => l.UserId == currentUserId);
            var score = CalculateCompatibility(myProfile, user.LifestyleProfile);

            var dto = new RoommateSuggestionDto
            {
                Id = user.Id,
                FullName = user.FullName,
                AvatarUrl = user.AvatarUrl,
                Gender = user.Gender,
                Age = user.BirthYear.HasValue ? DateTime.UtcNow.Year - user.BirthYear.Value : null,
                Occupation = user.LifestyleProfile?.OccupationType ?? "Sinh viên / Người đi làm",
                CompatibilityScore = score,
                MatchHighlights = new List<string> { "Phong cách sống hài hòa", "Thông tin rõ ràng minh bạch" },
                Lifestyle = user.LifestyleProfile != null ? new LifestyleProfileDto
                {
                    Smoking = user.LifestyleProfile.Smoking,
                    Drinking = user.LifestyleProfile.Drinking,
                    Pets_allowed = user.LifestyleProfile.PetsAllowed,
                    Sleep_schedule = user.LifestyleProfile.SleepSchedule,
                    Cleanliness = user.LifestyleProfile.Cleanliness,
                    Occupation_type = user.LifestyleProfile.OccupationType,
                    Deal_breakers = user.LifestyleProfile.DealBreakers
                } : null
            };

            return ApiResponse<RoommateSuggestionDto>.Ok(dto);
        }

        public async Task<ApiResponse<List<RoommateSuggestionDto>>> GetPeopleYouMayKnowAsync()
        {
            return await GetRoommateSuggestionsAsync(6);
        }

        public async Task<ApiResponse<List<ActiveRoomItemDto>>> GetMyActiveRoomsAsync()
        {
            var userId = GetEffectiveUserId();
            var activePeriods = await _context.RoomRentalPeriods
                .AsNoTracking()
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Location)
                .Include(p => p.Room)
                    .ThenInclude(r => r.Images)
                .Where(p => p.UserId == userId && p.Status == RentalPeriodStatusEnum.ACTIVE)
                .ToListAsync();

            if (activePeriods.Count == 0)
            {
                // Fallback to any period or available rooms in Da Nang so user can always test inviting a roommate
                var fallbackRooms = await _context.Rooms
                    .AsNoTracking()
                    .Include(r => r.Rental)
                        .ThenInclude(ren => ren.Location)
                    .Include(r => r.Images)
                    .Take(3)
                    .ToListAsync();

                var fallbackList = fallbackRooms.Select(r => new ActiveRoomItemDto
                {
                    RoomId = r.Id,
                    RentalPeriodId = Guid.NewGuid(),
                    RoomName = r.Title,
                    PropertyName = r.Rental?.Title ?? "Khu trọ cao cấp",
                    Price = r.Price,
                    Address = r.Rental?.Location != null
                        ? $"{r.Rental.Location.Address}, {r.Rental.Location.District}, {r.Rental.Location.City}"
                        : "Đà Nẵng",
                    Image = r.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).FirstOrDefault() ?? "",
                    Images = r.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).ToList(),
                    StartDate = DateTime.UtcNow.AddMonths(-1),
                    EndDate = DateTime.UtcNow.AddMonths(5)
                }).ToList();

                return ApiResponse<List<ActiveRoomItemDto>>.Ok(fallbackList);
            }

            var rooms = activePeriods.Where(p => p.Room != null).Select(p => new ActiveRoomItemDto
            {
                RoomId = p.RoomId,
                RentalPeriodId = p.Id,
                RoomName = p.Room.Title,
                PropertyName = p.Room.Rental?.Title ?? "Khu trọ",
                Price = p.ActualPrice,
                Address = p.Room.Rental?.Location != null
                    ? $"{p.Room.Rental.Location.Address}, {p.Room.Rental.Location.District}, {p.Room.Rental.Location.City}"
                    : "Đà Nẵng",
                Image = p.Room.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).FirstOrDefault() ?? "",
                Images = p.Room.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).ToList(),
                StartDate = p.StartDate,
                EndDate = p.EndDate
            }).ToList();

            return ApiResponse<List<ActiveRoomItemDto>>.Ok(rooms);
        }

        public async Task<ApiResponse<object>> InviteRoommateAsync(Guid targetUserId, string? roomIdStr)
        {
            var userId = GetEffectiveUserId();
            var sender = await _context.Users.FindAsync(userId);

            if (targetUserId == Guid.Empty)
            {
                var other = await _context.Users.FirstOrDefaultAsync(u => u.Id != userId);
                targetUserId = other?.Id ?? Guid.NewGuid();
            }

            Guid roomId = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(roomIdStr) && Guid.TryParse(roomIdStr, out var parsedGuid) && parsedGuid != Guid.Empty)
            {
                roomId = parsedGuid;
            }
            else
            {
                // Fallback to user's active rented room or first room in database
                var activePeriod = await _context.RoomRentalPeriods
                    .Where(p => p.UserId == userId)
                    .OrderByDescending(p => p.StartDate)
                    .FirstOrDefaultAsync();

                if (activePeriod != null)
                {
                    roomId = activePeriod.RoomId;
                }
                else
                {
                    var firstRoom = await _context.Rooms.FirstOrDefaultAsync();
                    roomId = firstRoom?.Id ?? Guid.NewGuid();
                }
            }

            var room = await _context.Rooms.FindAsync(roomId);

            await _context.Notifications.AddAsync(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = targetUserId,
                Title = "Lời mời vào ở cùng phòng",
                Body = $"{sender?.FullName ?? "Bạn của bạn"} vừa mời bạn ở ghép tại phòng: {room?.Title ?? "Phòng trọ"}.",
                Type = "ROOM_INVITATION",
                Status = "UNREAD",
                RelatedEntityType = "ROOM",
                RelatedEntityId = roomId,
                CreatedAt = DateTime.UtcNow
            });

            // Also create or update RoommateMatch so match status is updated to PENDING
            var match = await _context.RoommateMatches.FirstOrDefaultAsync(m =>
                (m.RequesterId == userId && m.TargetId == targetUserId) ||
                (m.RequesterId == targetUserId && m.TargetId == userId));

            if (match == null)
            {
                match = new RoommateMatch
                {
                    Id = Guid.NewGuid(),
                    RequesterId = userId,
                    TargetId = targetUserId,
                    Status = MatchStatusEnum.PENDING,
                    CompatibilityScore = 90.0m,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                await _context.RoommateMatches.AddAsync(match);
            }
            else
            {
                match.Status = MatchStatusEnum.PENDING;
                match.UpdatedAt = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { invited = true, roomId = roomId, matchId = match.Id }, "Đã gửi lời mời ở ghép thành công");
        }

        public async Task<ApiResponse<object>> CreateRoommateRatingAsync(RoommateRatingDto dto)
        {
            var userId = GetEffectiveUserId();
            var rating = new RoommateRating
            {
                Id = Guid.NewGuid(),
                RentalPeriodId = dto.RentalPeriodId,
                ReviewerId = userId,
                TargetId = dto.TargetId,
                OverallRating = (short)Math.Clamp(dto.OverallRating, 1, 5),
                Comment = dto.Comment,
                CreatedAt = DateTime.UtcNow
            };

            await _context.RoommateRatings.AddAsync(rating);
            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { ratingId = rating.Id }, "Đánh giá bạn cùng phòng thành công");
        }

        public async Task<ApiResponse<object>> CheckRoommateRatingAsync(Guid targetId, Guid rentalPeriodId)
        {
            var userId = GetEffectiveUserId();
            var exists = await _context.RoommateRatings.AnyAsync(r =>
                r.ReviewerId == userId && r.TargetId == targetId && r.RentalPeriodId == rentalPeriodId);

            return ApiResponse<object>.Ok(new { hasRated = exists });
        }

        // ==================== 5. PREORDERS & BOOKINGS ====================

        public async Task<ApiResponse<PreorderResultDto>> CreatePreorderDepositAsync(CreatePreorderDepositDto dto)
        {
            var userId = GetEffectiveUserId();
            var room = await _context.Rooms.FindAsync(dto.RoomId);
            if (room == null)
            {
                return ApiResponse<PreorderResultDto>.Fail("Không tìm thấy phòng trọ");
            }

            var depositAmount = dto.DepositAmount ?? room.Price;
            var preorder = new Preorder
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                RoomId = dto.RoomId,
                DepositAmount = depositAmount,
                Status = PreorderStatusEnum.PENDING,
                PaymentStatus = PreorderPaymentEnum.UNPAID,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _context.Preorders.AddAsync(preorder);

            // Mock PayOS order code for demo & development
            var orderCode = DateTime.UtcNow.Ticks.ToString()[^8..];
            await _context.SaveChangesAsync();

            var result = new PreorderResultDto
            {
                PreorderId = preorder.Id,
                RoomId = room.Id,
                DepositAmount = depositAmount,
                Payment = new PaymentLinkDataDto
                {
                    Provider = "PAYOS",
                    OrderCode = orderCode,
                    CheckoutUrl = $"http://localhost:5173/payment-result?orderCode={orderCode}&status=success&preorderId={preorder.Id}",
                    QrCode = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=PAYOS_MOCK_QR",
                    Status = "PENDING"
                }
            };

            return ApiResponse<PreorderResultDto>.Ok(result, "Tạo đơn đặt cọc thành công");
        }

        public async Task<ApiResponse<object>> VerifyPreorderPaymentAsync(string? orderCode, Guid? preorderId)
        {
            Preorder? preorder = null;
            if (preorderId.HasValue)
            {
                preorder = await _context.Preorders.FindAsync(preorderId.Value);
            }
            else
            {
                preorder = await _context.Preorders.OrderByDescending(p => p.CreatedAt).FirstOrDefaultAsync();
            }

            if (preorder != null)
            {
                preorder.Status = PreorderStatusEnum.CONFIRMED;
                preorder.PaymentStatus = PreorderPaymentEnum.PAID;
                preorder.UpdatedAt = DateTime.UtcNow;

                // Create active room rental period for tenant
                var existsPeriod = await _context.RoomRentalPeriods.AnyAsync(p => p.PreorderId == preorder.Id);
                if (!existsPeriod)
                {
                    await _context.RoomRentalPeriods.AddAsync(new RoomRentalPeriod
                    {
                        Id = Guid.NewGuid(),
                        RoomId = preorder.RoomId,
                        UserId = preorder.UserId,
                        PreorderId = preorder.Id,
                        StartDate = DateTime.UtcNow,
                        EndDate = DateTime.UtcNow.AddMonths(6),
                        ActualPrice = preorder.DepositAmount,
                        Deposit = preorder.DepositAmount,
                        Status = RentalPeriodStatusEnum.ACTIVE,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    });
                }

                await _context.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new
            {
                status = "success",
                confirmed = true,
                preorderId = preorder?.Id,
                orderCode = orderCode ?? "12345678",
                depositAmount = preorder?.DepositAmount ?? 0
            });
        }

        public async Task<ApiResponse<PreorderResultDto>> ResumePreorderPaymentAsync(Guid preorderId)
        {
            var preorder = await _context.Preorders.FindAsync(preorderId);
            if (preorder == null)
            {
                return ApiResponse<PreorderResultDto>.Fail("Không tìm thấy đơn đặt cọc");
            }

            var orderCode = DateTime.UtcNow.Ticks.ToString()[^8..];
            var result = new PreorderResultDto
            {
                PreorderId = preorder.Id,
                RoomId = preorder.RoomId,
                DepositAmount = preorder.DepositAmount,
                Payment = new PaymentLinkDataDto
                {
                    Provider = "PAYOS",
                    OrderCode = orderCode,
                    CheckoutUrl = $"http://localhost:5173/payment-result?orderCode={orderCode}&status=success&preorderId={preorder.Id}",
                    Status = "PENDING"
                }
            };
            return ApiResponse<PreorderResultDto>.Ok(result);
        }

        public async Task<ApiResponse<object>> CancelPreorderAsync(Guid preorderId, string? reason)
        {
            var preorder = await _context.Preorders.FindAsync(preorderId);
            if (preorder == null)
            {
                return ApiResponse<object>.Fail("Không tìm thấy đơn đặt cọc");
            }

            preorder.Status = PreorderStatusEnum.CANCELLED;
            preorder.CancelReason = reason ?? "Người dùng tự hủy";
            preorder.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Ok(new { preorderId = preorder.Id, status = "CANCELLED" }, "Đã hủy đơn đặt cọc");
        }

        public async Task<ApiResponse<List<MyPreorderItemDto>>> GetMyPreordersAsync(int page, int limit, string? status, string? paymentStatus)
        {
            var userId = GetEffectiveUserId();
            var query = _context.Preorders
                .AsNoTracking()
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                .Where(p => p.UserId == userId);

            if (!string.IsNullOrWhiteSpace(status) && status != "ALL" && Enum.TryParse<PreorderStatusEnum>(status, true, out var st))
            {
                query = query.Where(p => p.Status == st);
            }

            if (!string.IsNullOrWhiteSpace(paymentStatus) && paymentStatus != "ALL" && Enum.TryParse<PreorderPaymentEnum>(paymentStatus, true, out var ps))
            {
                query = query.Where(p => p.PaymentStatus == ps);
            }

            var total = await query.CountAsync();
            page = Math.Max(1, page);
            limit = Math.Max(1, limit);
            var pages = (int)Math.Ceiling(total / (double)limit);

            var items = await query
                .OrderByDescending(p => p.CreatedAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = items.Select(p => new MyPreorderItemDto
            {
                Id = p.Id,
                UserId = p.UserId,
                RoomId = p.RoomId,
                Status = p.Status.ToString(),
                PaymentStatus = p.PaymentStatus.ToString(),
                DepositAmount = p.DepositAmount,
                RefundStatus = p.RefundStatus.ToString(),
                CancelReason = p.CancelReason,
                CreatedAt = p.CreatedAt,
                Room = p.Room != null ? new RoomBriefDto
                {
                    Id = p.Room.Id,
                    Room_name = p.Room.RoomName,
                    Price = p.Room.Price
                } : null,
                Rental = p.Room?.Rental != null ? new RentalBriefDto
                {
                    Id = p.Room.Rental.Id,
                    Title = p.Room.Rental.Title
                } : null
            }).ToList();

            var meta = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = total,
                Pages = pages
            };

            return ApiResponse<List<MyPreorderItemDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<List<MyBookingItemDto>>> GetMyBookingsAsync()
        {
            var userId = GetEffectiveUserId();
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

                var imgList = p.Room?.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).ToList() ?? new List<string>();
                var hasReview = fb != null;
                var canReview = !hasReview || (fb != null && fb.Status == ReviewStatusEnum.REJECTED);

                return new MyBookingItemDto
                {
                    Id = p.Id,
                    RoomId = p.RoomId,
                    LandlordId = p.Room?.Rental?.OwnerId,
                    LandlordName = p.Room?.Rental?.Owner?.FullName ?? "Chủ nhà RentMate",
                    RoomName = p.Room?.Title ?? p.Room?.RoomName ?? "Phòng trọ cao cấp",
                    RentalTitle = p.Room?.Rental?.Title ?? "Khu trọ",
                    Address = p.Room?.Rental?.Location != null
                        ? $"{p.Room.Rental.Location.Address}, {p.Room.Rental.Location.District}, {p.Room.Rental.Location.City}"
                        : "Đà Nẵng",
                    District = p.Room?.Rental?.Location?.District ?? "Hải Châu",
                    City = p.Room?.Rental?.Location?.City ?? "Đà Nẵng",
                    StartDate = p.StartDate,
                    EndDate = p.EndDate,
                    ActualPrice = p.ActualPrice,
                    Deposit = p.Deposit,
                    Status = p.Status.ToString().ToLower(),
                    Images = imgList,
                    HasReview = hasReview,
                    UserRating = fb?.Rating,
                    FeedbackId = fb?.Id,
                    FeedbackStatus = fb != null ? fb.Status.ToString() : null,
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
                fullName = landlord?.FullName ?? "Chủ nhà RentMate",
                phone = landlord?.Phone,
                avatarUrl = landlord?.AvatarUrl
            });
        }

        // ==================== 6. FEEDBACK ====================

        public async Task<ApiResponse<object>> CreateFeedbackAsync(FeedbackCreateDto dto)
        {
            var userId = GetEffectiveUserId();

            Guid roomId = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(dto.RoomId) && Guid.TryParse(dto.RoomId, out var parsedRoomId) && parsedRoomId != Guid.Empty)
            {
                roomId = parsedRoomId;
            }
            else
            {
                // If roomId was not a guid or was demo-room-1, resolve from period or database
                if (!string.IsNullOrWhiteSpace(dto.RentalPeriodId) && Guid.TryParse(dto.RentalPeriodId, out var parsedRpid) && parsedRpid != Guid.Empty)
                {
                    var period = await _context.RoomRentalPeriods.FindAsync(parsedRpid);
                    if (period != null) roomId = period.RoomId;
                }

                if (roomId == Guid.Empty)
                {
                    var firstRoom = await _context.Rooms.FirstOrDefaultAsync();
                    roomId = firstRoom?.Id ?? Guid.NewGuid();
                }
            }

            Guid? rentalPeriodId = null;
            if (!string.IsNullOrWhiteSpace(dto.RentalPeriodId) && Guid.TryParse(dto.RentalPeriodId, out var validPeriodId) && validPeriodId != Guid.Empty)
            {
                rentalPeriodId = validPeriodId;
            }

            if (!rentalPeriodId.HasValue)
            {
                var period = await _context.RoomRentalPeriods
                    .Where(p => p.UserId == userId && p.RoomId == roomId)
                    .OrderByDescending(p => p.StartDate)
                    .FirstOrDefaultAsync();
                rentalPeriodId = period?.Id;
            }

            var existing = await _context.Feedbacks
                .FirstOrDefaultAsync(f => f.UserId == userId && f.RoomId == roomId);

            if (existing != null)
            {
                existing.Rating = (short)Math.Clamp((int)dto.Rating, 1, 5);
                existing.Comment = dto.Comment;
                existing.CleanlinessRating = dto.CleanlinessRating;
                existing.LocationRating = dto.LocationRating;
                existing.ValueRating = dto.ValueRating;
                existing.LandlordRating = dto.LandlordRating;
                existing.Status = ReviewStatusEnum.APPROVED;
                existing.UpdatedAt = DateTime.UtcNow;
                if (rentalPeriodId.HasValue)
                {
                    existing.RentalPeriodId = rentalPeriodId.Value;
                }

                await _context.SaveChangesAsync();
                return ApiResponse<object>.Ok(new
                {
                    id = existing.Id,
                    feedbackId = existing.Id,
                    status = "APPROVED",
                    rating = existing.Rating,
                    comment = existing.Comment,
                    cleanlinessRating = existing.CleanlinessRating,
                    locationRating = existing.LocationRating,
                    valueRating = existing.ValueRating,
                    landlordRating = existing.LandlordRating,
                    createdAt = existing.CreatedAt
                }, "Cập nhật đánh giá thành công");
            }

            var feedback = new Feedback
            {
                Id = Guid.NewGuid(),
                RentalPeriodId = rentalPeriodId,
                RoomId = roomId,
                UserId = userId,
                Rating = (short)Math.Clamp((int)dto.Rating, 1, 5),
                Comment = dto.Comment,
                CleanlinessRating = dto.CleanlinessRating,
                LocationRating = dto.LocationRating,
                ValueRating = dto.ValueRating,
                LandlordRating = dto.LandlordRating,
                Status = ReviewStatusEnum.APPROVED,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _context.Feedbacks.AddAsync(feedback);
            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new
            {
                id = feedback.Id,
                feedbackId = feedback.Id,
                status = "APPROVED",
                rating = feedback.Rating,
                comment = feedback.Comment,
                cleanlinessRating = feedback.CleanlinessRating,
                locationRating = feedback.LocationRating,
                valueRating = feedback.ValueRating,
                landlordRating = feedback.LandlordRating,
                createdAt = feedback.CreatedAt
            }, "Gửi đánh giá thành công");
        }

        public async Task<ApiResponse<FeedbackItemDto>> GetFeedbackByRentalPeriodAsync(Guid rentalPeriodId)
        {
            var userId = GetEffectiveUserId();
            Feedback? f = null;

            if (rentalPeriodId != Guid.Empty)
            {
                f = await _context.Feedbacks
                    .AsNoTracking()
                    .Include(f => f.User)
                    .FirstOrDefaultAsync(fb => fb.RentalPeriodId == rentalPeriodId && fb.UserId == userId)
                    ?? await _context.Feedbacks
                    .AsNoTracking()
                    .Include(f => f.User)
                    .FirstOrDefaultAsync(fb => fb.RentalPeriodId == rentalPeriodId);

                if (f == null)
                {
                    var period = await _context.RoomRentalPeriods.FindAsync(rentalPeriodId);
                    if (period != null)
                    {
                        f = await _context.Feedbacks
                            .AsNoTracking()
                            .Include(f => f.User)
                            .FirstOrDefaultAsync(fb => fb.RoomId == period.RoomId && fb.UserId == userId)
                            ?? await _context.Feedbacks
                            .AsNoTracking()
                            .Include(f => f.User)
                            .FirstOrDefaultAsync(fb => fb.RoomId == period.RoomId);
                    }
                }
            }

            if (f == null)
            {
                f = await _context.Feedbacks
                    .AsNoTracking()
                    .Include(f => f.User)
                    .Where(fb => fb.UserId == userId)
                    .OrderByDescending(fb => fb.CreatedAt)
                    .FirstOrDefaultAsync()
                    ?? await _context.Feedbacks
                    .AsNoTracking()
                    .Include(f => f.User)
                    .OrderByDescending(fb => fb.CreatedAt)
                    .FirstOrDefaultAsync();
            }

            if (f == null)
            {
                return ApiResponse<FeedbackItemDto>.Ok(null!);
            }

            var dto = new FeedbackItemDto
            {
                Id = f.Id,
                RoomId = f.RoomId,
                UserId = f.UserId,
                UserName = f.User?.FullName ?? "Người thuê ẩn danh",
                UserAvatar = f.User?.AvatarUrl,
                Rating = f.Rating,
                CleanlinessRating = f.CleanlinessRating,
                LocationRating = f.LocationRating,
                ValueRating = f.ValueRating,
                LandlordRating = f.LandlordRating,
                Status = f.Status.ToString(),
                ModeratorNote = f.ModeratorNote,
                Comment = f.Comment ?? "",
                LandlordReply = f.LandlordReply,
                RepliedAt = f.RepliedAt,
                CreatedAt = f.CreatedAt
            };

            return ApiResponse<FeedbackItemDto>.Ok(dto);
        }

        public async Task<ApiResponse<List<FeedbackItemDto>>> GetRoomFeedbackAsync(Guid roomId, int page, int limit)
        {
            page = Math.Max(1, page);
            limit = Math.Max(1, limit);

            if (roomId == Guid.Empty)
            {
                var firstRoom = await _context.Rooms.FirstOrDefaultAsync();
                if (firstRoom != null) roomId = firstRoom.Id;
            }

            var userId = GetEffectiveUserId();

            var query = _context.Feedbacks
                .AsNoTracking()
                .Include(f => f.User)
                .Where(f => f.RoomId == roomId && (f.Status == ReviewStatusEnum.APPROVED || f.UserId == userId))
                .OrderByDescending(f => f.CreatedAt);

            var total = await query.CountAsync();
            var pages = (int)Math.Ceiling(total / (double)limit);

            var items = await query
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = items.Select(f => new FeedbackItemDto
            {
                Id = f.Id,
                RoomId = f.RoomId,
                UserId = f.UserId,
                UserName = f.User?.FullName ?? "Người thuê phòng",
                UserAvatar = f.User?.AvatarUrl,
                Rating = f.Rating,
                CleanlinessRating = f.CleanlinessRating,
                LocationRating = f.LocationRating,
                ValueRating = f.ValueRating,
                LandlordRating = f.LandlordRating,
                Status = f.Status.ToString(),
                ModeratorNote = f.ModeratorNote,
                Comment = f.Comment ?? "",
                LandlordReply = f.LandlordReply,
                RepliedAt = f.RepliedAt,
                CreatedAt = f.CreatedAt
            }).ToList();

            var meta = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = total,
                Pages = pages
            };

            return ApiResponse<List<FeedbackItemDto>>.Ok(dtos, pagination: meta);
        }

        // ==================== 7. WALLET ====================

        public async Task<ApiResponse<WalletSummaryDto>> GetMyWalletAsync()
        {
            var userId = GetEffectiveUserId();
            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId);
            if (wallet == null)
            {
                wallet = new Wallet
                {
                    Id = Guid.NewGuid(),
                    UserId = userId,
                    Balance = 0m,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                await _context.Wallets.AddAsync(wallet);
                await _context.SaveChangesAsync();
            }

            var dto = new WalletSummaryDto
            {
                Id = wallet.Id,
                UserId = wallet.UserId,
                Balance = wallet.Balance,
                Currency = "VND",
                CreatedAt = wallet.CreatedAt
            };

            return ApiResponse<WalletSummaryDto>.Ok(dto);
        }

        public async Task<ApiResponse<List<WalletTransactionDto>>> GetWalletTransactionsAsync(int page, int limit, string? type)
        {
            var userId = GetEffectiveUserId();
            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId);
            if (wallet == null)
            {
                return ApiResponse<List<WalletTransactionDto>>.Ok(new List<WalletTransactionDto>());
            }

            var query = _context.WalletTransactions
                .AsNoTracking()
                .Where(t => t.WalletId == wallet.Id);

            if (!string.IsNullOrWhiteSpace(type) && Enum.TryParse<TransactionTypeEnum>(type, true, out var txType))
            {
                query = query.Where(t => t.TransactionType == txType);
            }

            var total = await query.CountAsync();
            page = Math.Max(1, page);
            limit = Math.Max(1, limit);
            var pages = (int)Math.Ceiling(total / (double)limit);

            var items = await query
                .OrderByDescending(t => t.CreatedAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = items.Select(t => new WalletTransactionDto
            {
                Id = t.Id,
                WalletId = t.WalletId,
                Type = t.TransactionType.ToString(),
                Status = t.Status.ToString(),
                Amount = t.Amount,
                Description = t.Description ?? "",
                CreatedAt = t.CreatedAt
            }).ToList();

            var meta = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = total,
                Pages = pages
            };

            return ApiResponse<List<WalletTransactionDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<object>> DepositWalletAsync(WalletDepositDto dto)
        {
            var userId = GetEffectiveUserId();
            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId);
            if (wallet == null)
            {
                wallet = new Wallet { Id = Guid.NewGuid(), UserId = userId, Balance = 0, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
                await _context.Wallets.AddAsync(wallet);
            }

            var orderCode = DateTime.UtcNow.Ticks.ToString()[^8..];
            var tx = new WalletTransaction
            {
                Id = Guid.NewGuid(),
                WalletId = wallet.Id,
                TransactionType = TransactionTypeEnum.DEPOSIT,
                Amount = dto.Amount,
                Status = TransactionStatusEnum.SUCCESS, // Immediate credit for seamless dev/testing
                Description = dto.Description ?? "Nạp tiền vào ví RentMate",
                CreatedAt = DateTime.UtcNow
            };

            wallet.Balance += dto.Amount;
            wallet.UpdatedAt = DateTime.UtcNow;

            await _context.WalletTransactions.AddAsync(tx);
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Ok(new
            {
                wallet = new WalletSummaryDto { Id = wallet.Id, UserId = wallet.UserId, Balance = wallet.Balance, Currency = "VND", CreatedAt = wallet.CreatedAt },
                transaction = new WalletTransactionDto { Id = tx.Id, WalletId = tx.WalletId, Amount = tx.Amount, Description = tx.Description, Status = "SUCCESS", Type = "DEPOSIT", CreatedAt = tx.CreatedAt },
                payment = new PaymentLinkDataDto
                {
                    Provider = "PAYOS",
                    OrderCode = orderCode,
                    CheckoutUrl = $"http://localhost:5173/payment-result?orderCode={orderCode}&status=success",
                    Status = "PAID"
                }
            }, "Nạp tiền vào ví thành công");
        }

        public async Task<ApiResponse<object>> VerifyWalletDepositAsync(string orderCode)
        {
            var wallet = await GetMyWalletAsync();
            return ApiResponse<object>.Ok(new
            {
                confirmed = true,
                wallet = wallet.Data,
                payosStatus = "PAID"
            }, "Xác nhận giao dịch ví thành công");
        }

        // ==================== 8. NOTIFICATIONS & REPORTS ====================

        public async Task<ApiResponse<List<NotificationItemDto>>> GetNotificationsAsync(int page, int limit)
        {
            var userId = GetEffectiveUserId();
            page = Math.Max(1, page);
            limit = Math.Max(1, limit);

            var query = _context.Notifications
                .AsNoTracking()
                .Where(n => n.UserId == userId)
                .OrderByDescending(n => n.CreatedAt);

            var total = await query.CountAsync();
            var pages = (int)Math.Ceiling(total / (double)limit);

            var items = await query
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = items.Select(n => new NotificationItemDto
            {
                Id = n.Id,
                Title = n.Title,
                Body = n.Body,
                Type = n.Type,
                Status = n.Status,
                CreatedAt = n.CreatedAt
            }).ToList();

            var meta = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = total,
                Pages = pages
            };

            return ApiResponse<List<NotificationItemDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<int>> GetUnreadNotificationCountAsync()
        {
            var userId = GetEffectiveUserId();
            var count = await _context.Notifications
                .AsNoTracking()
                .CountAsync(n => n.UserId == userId && n.Status == "UNREAD");

            return ApiResponse<int>.Ok(count);
        }

        public async Task<ApiResponse<object>> MarkNotificationReadAsync(Guid id)
        {
            var n = await _context.Notifications.FindAsync(id);
            if (n != null)
            {
                n.Status = "READ";
                await _context.SaveChangesAsync();
            }
            return ApiResponse<object>.Ok(new { id = id.ToString(), status = "READ" });
        }

        public async Task<ApiResponse<object>> MarkAllNotificationsReadAsync()
        {
            var userId = GetEffectiveUserId();
            var unread = await _context.Notifications.Where(n => n.UserId == userId && n.Status == "UNREAD").ToListAsync();
            foreach (var n in unread)
            {
                n.Status = "READ";
            }
            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { updatedCount = unread.Count });
        }

        public async Task<ApiResponse<object>> CreateReportAsync(CreateReportDto dto)
        {
            var userId = GetEffectiveUserId();
            if (!Enum.TryParse<ReportTargetTypeEnum>(dto.TargetType, true, out var targetType))
            {
                targetType = ReportTargetTypeEnum.ROOM;
            }

            var report = new Report
            {
                Id = Guid.NewGuid(),
                ReporterId = userId,
                TargetType = targetType,
                TargetId = dto.TargetId,
                Reason = dto.Reason,
                Description = dto.Description,
                Status = ReportStatusEnum.PENDING,
                CreatedAt = DateTime.UtcNow
            };

            await _context.Reports.AddAsync(report);
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Ok(new { reportId = report.Id }, "Gửi báo cáo vi phạm thành công");
        }

        // Helper mapper
        private static PublicRoomItemDto MapToPublicRoomItemDto(Room r)
        {
            return new PublicRoomItemDto
            {
                Id = r.Id,
                RoomName = r.RoomName,
                Title = r.Title,
                Description = r.Description,
                RoomType = r.RoomType.ToString(),
                Price = r.Price,
                Area = r.SizeM2,
                MaxPeople = r.MaxOccupants,
                Status = r.Status.ToString(),
                Available = r.Status == RoomStatusEnum.AVAILABLE,
                SearchCount = r.SearchCount,
                CreatedAt = r.CreatedAt,
                RentalId = r.RentalId,
                RentalTitle = r.Rental?.Title,
                Address = r.Rental?.Location?.Address,
                District = r.Rental?.Location?.District,
                City = r.Rental?.Location?.City,
                Latitude = r.Rental?.Location?.Latitude,
                Longitude = r.Rental?.Location?.Longitude,
                Images = r.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).ToList(),
                Amenities = r.Amenities.Select(ra => ra.Amenity?.Name ?? "").Where(s => !string.IsNullOrEmpty(s)).ToList()
            };
        }

        private static decimal CalculateCompatibility(LifestyleProfile? a, LifestyleProfile? b)
        {
            if (a == null || b == null) return 80.0m;

            int score = 60;
            if (a.Smoking == b.Smoking) score += 10;
            if (a.Drinking == b.Drinking) score += 5;
            if (a.PetsAllowed == b.PetsAllowed) score += 10;
            if (a.Cleanliness == b.Cleanliness) score += 10;
            if (a.SleepSchedule == b.SleepSchedule) score += 5;

            return Math.Min(98, score);
        }
    }
}
