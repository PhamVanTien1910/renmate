using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class UserPreference : GuidIdTrackable
    {
        public Guid UserId { get; set; }
        public decimal? BudgetMin { get; set; }
        public decimal? BudgetMax { get; set; }
        public string? PreferredGender { get; set; }
        public int? PreferredRoommateAgeMin { get; set; }
        public int? PreferredRoommateAgeMax { get; set; }
        public RoomTypeEnum? RoomType { get; set; }
        public decimal? MaxDistanceKm { get; set; }
        public decimal? LifestyleMatchWeight { get; set; } = 0.70m;
        public bool PetFriendly { get; set; } = false;
        public bool TransportNearby { get; set; } = false;
        public int SafetyPriority { get; set; } = 1;
        public DateTime? MoveInDateMin { get; set; }
        public DateTime? MoveInDateMax { get; set; }
        public int? PreferredLeaseMonths { get; set; }

        public virtual User User { get; set; } = null!;
        public virtual ICollection<UserPreferenceDistrict> PreferredDistricts { get; set; } = new List<UserPreferenceDistrict>();
        public virtual ICollection<UserPreferenceAmenity> PreferredAmenities { get; set; } = new List<UserPreferenceAmenity>();
    }

    public class UserPreferenceDistrict
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid PreferenceId { get; set; }
        public string City { get; set; } = null!;
        public string District { get; set; } = null!;

        public virtual UserPreference Preference { get; set; } = null!;
    }

    public class UserPreferenceAmenity
    {
        public Guid PreferenceId { get; set; }
        public Guid AmenityId { get; set; }
        public bool IsMustHave { get; set; } = false;

        public virtual UserPreference Preference { get; set; } = null!;
        public virtual Amenity Amenity { get; set; } = null!;
    }
}
