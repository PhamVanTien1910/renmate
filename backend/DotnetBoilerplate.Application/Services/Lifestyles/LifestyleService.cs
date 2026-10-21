using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications.Lifestyles;

namespace DotnetBoilerplate.Application.Services.Lifestyles
{
    public class LifestyleService : ILifestyleService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly ILifestyleProfileRepository _lifestyleProfileRepository;
        private readonly IInterestRepository _interestRepository;
        private readonly IUserInterestRepository _userInterestRepository;
        private readonly IUserLanguageRepository _userLanguageRepository;
        private readonly ICurrentUserService _currentUserService;

        public LifestyleService(
            IUnitOfWork unitOfWork,
            ILifestyleProfileRepository lifestyleProfileRepository,
            IInterestRepository interestRepository,
            IUserInterestRepository userInterestRepository,
            IUserLanguageRepository userLanguageRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _lifestyleProfileRepository = lifestyleProfileRepository;
            _interestRepository = interestRepository;
            _userInterestRepository = userInterestRepository;
            _userLanguageRepository = userLanguageRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<LifestyleProfileDto>> GetLifestyleAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var p = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(userId));
            var interests = await _userInterestRepository.GetInterestNamesAsync(userId);
            var languages = await _userLanguageRepository.GetLanguageCodesAsync(userId);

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
            var p = await _lifestyleProfileRepository.FristOrDefaultAsync(new LifestyleProfileByUserSpecification(userId));
            if (p == null)
            {
                p = new LifestyleProfile { Id = Guid.NewGuid(), UserId = userId };
                ApplyProfile(p, dto);
                await _lifestyleProfileRepository.AddAsync(p);
            }
            else
            {
                ApplyProfile(p, dto);
                _lifestyleProfileRepository.Update(p);
            }

            if (dto.Interests != null)
            {
                await SyncInterestsAsync(userId, dto.Interests);
            }

            await _unitOfWork.SaveChangesAsync();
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
            var current = await _userInterestRepository.ToListAsync(new UserInterestByUserSpecification(userId));
            foreach (var userInterest in current)
            {
                _userInterestRepository.Delete(userInterest);
            }

            foreach (var name in interestNames)
            {
                var interest = await _interestRepository.FristOrDefaultAsync(new InterestByNameSpecification(name));
                if (interest == null)
                {
                    interest = new Interest { Id = Guid.NewGuid(), Name = name };
                    await _interestRepository.AddAsync(interest);
                }
                await _userInterestRepository.AddAsync(new UserInterest { UserId = userId, InterestId = interest.Id });
            }
        }
    }
}
