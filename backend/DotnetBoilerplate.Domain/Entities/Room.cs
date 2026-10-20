using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Room : GuidIdTrackable
    {
        public Guid RentalId { get; set; }
        public string RoomName { get; set; } = null!;
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public RoomTypeEnum RoomType { get; set; } = RoomTypeEnum.PRIVATE;
        public decimal Price { get; set; }
        public decimal? SizeM2 { get; set; }
        public int MaxOccupants { get; set; } = 1;
        public RoomStatusEnum Status { get; set; } = RoomStatusEnum.PENDING;
        public int SearchCount { get; set; } = 0;
        public Guid? ModeratedBy { get; set; }
        public DateTime? ModeratedAt { get; set; }

        public virtual Rental Rental { get; set; } = null!;
        public virtual User? Moderator { get; set; }

        public virtual ICollection<RoomImage> Images { get; set; } = new List<RoomImage>();
        public virtual ICollection<RoomAmenity> Amenities { get; set; } = new List<RoomAmenity>();
        public virtual ICollection<FavoriteRoom> FavoritedByUsers { get; set; } = new List<FavoriteRoom>();
        public virtual ICollection<Preorder> Preorders { get; set; } = new List<Preorder>();
        public virtual ICollection<RoomRentalPeriod> RentalPeriods { get; set; } = new List<RoomRentalPeriod>();
        public virtual ICollection<Feedback> Feedbacks { get; set; } = new List<Feedback>();
        public virtual RoomTextEmbedding? TextEmbedding { get; set; }
        public virtual ICollection<UserRoomInteraction> Interactions { get; set; } = new List<UserRoomInteraction>();
    }

    public class RoomImage : GuidIdCreated
    {
        public Guid RoomId { get; set; }
        public string ImageUrl { get; set; } = null!;
        public bool IsPrimary { get; set; } = false;

        public virtual Room Room { get; set; } = null!;
        public virtual ICollection<ClipVector> ClipVectors { get; set; } = new List<ClipVector>();
    }

    public class Amenity
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = null!;
        public string? Icon { get; set; }

        public virtual ICollection<RoomAmenity> RoomAmenities { get; set; } = new List<RoomAmenity>();
        public virtual ICollection<UserPreferenceAmenity> UserPreferenceAmenities { get; set; } = new List<UserPreferenceAmenity>();
    }

    public class RoomAmenity
    {
        public Guid RoomId { get; set; }
        public Guid AmenityId { get; set; }

        public virtual Room Room { get; set; } = null!;
        public virtual Amenity Amenity { get; set; } = null!;
    }

    public class FavoriteRoom
    {
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual User User { get; set; } = null!;
        public virtual Room Room { get; set; } = null!;
    }
}
