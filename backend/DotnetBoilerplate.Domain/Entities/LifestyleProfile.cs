using DotnetBoilerplate.Domain.Common;

namespace DotnetBoilerplate.Domain.Entities
{
    public class LifestyleProfile : GuidIdTrackable
    {
        public Guid UserId { get; set; }
        public bool Smoking { get; set; } = false;
        public bool Drinking { get; set; } = false;
        public bool PetsAllowed { get; set; } = false;
        public bool WorkFromHome { get; set; } = false;
        public string? SleepSchedule { get; set; }
        public string? Bedtime { get; set; }
        public string? WakeTime { get; set; }
        public string? Cleanliness { get; set; }
        public string? NoiseTolerance { get; set; }
        public string? CookingFrequency { get; set; }
        public string? GuestFrequency { get; set; }
        public string? SocialLevel { get; set; }
        public string? PersonalityType { get; set; }
        public string? OccupationType { get; set; }
        public string? QuietHoursPreference { get; set; }
        public string? TemperaturePreference { get; set; }
        public string? DealBreakers { get; set; }
        public DateTime? MoveInDate { get; set; }
        public int? PreferredLeaseMonths { get; set; }

        public virtual User User { get; set; } = null!;
    }
}
