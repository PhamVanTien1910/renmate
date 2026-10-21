using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Lifestyles;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Lifestyles
{
    public class LifestyleService : ILifestyleService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public LifestyleService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<LifestyleProfileDto>> GetLifestyleAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var p = await _context.LifestyleProfiles
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.UserId == userId);

            var interests = await _context.UserInterests
                .AsNoTracking()
                .Where(ui => ui.UserId == userId)
                .Select(ui => ui.Interest.Name)
                .ToListAsync();

            var languages = await _context.UserLanguages
                .AsNoTracking()
                .Where(ul => ul.UserId == userId)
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
            var userId = _currentUserService.GetEffectiveUserId();
            var p = await _context.LifestyleProfiles.FirstOrDefaultAsync(l => l.UserId == userId);
            if (p == null)
            {
                p = new LifestyleProfile { Id = Guid.NewGuid(), UserId = userId };
                await _context.LifestyleProfiles.AddAsync(p);
            }

            ApplyProfile(p, dto);

            if (dto.Interests != null)
            {
                await SyncInterestsAsync(userId, dto.Interests);
            }

            await _context.SaveChangesAsync();
            return await GetLifestyleAsync();
        }

        private static void ApplyProfile(LifestyleProfile p, LifestyleProfileDto dto)
        {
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
            if (DateTime.TryParse(dto.Move_in_date, out var moveInDate))
            {
                p.MoveInDate = moveInDate;
            }
        }

        private async Task SyncInterestsAsync(Guid userId, IEnumerable<string> interestNames)
        {
            var current = await _context.UserInterests.Where(ui => ui.UserId == userId).ToListAsync();
            _context.UserInterests.RemoveRange(current);

            foreach (var name in interestNames)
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
    }
}
