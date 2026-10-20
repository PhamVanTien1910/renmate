using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Rental : GuidIdTrackable
    {
        public Guid OwnerId { get; set; }
        public Guid LocationId { get; set; }
        public string Title { get; set; } = null!;
        public string? Summary { get; set; }
        public string? Description { get; set; }
        public PropertyTypeEnum PropertyType { get; set; } = PropertyTypeEnum.boarding_house;
        public int AvailableRooms { get; set; } = 0;
        public RentalStatusEnum Status { get; set; } = RentalStatusEnum.PENDING;
        public Guid? ModeratedBy { get; set; }
        public DateTime? ModeratedAt { get; set; }

        public virtual User Owner { get; set; } = null!;
        public virtual Location Location { get; set; } = null!;
        public virtual User? Moderator { get; set; }

        public virtual ICollection<RentalImage> Images { get; set; } = new List<RentalImage>();
        public virtual ICollection<RentalDocument> Documents { get; set; } = new List<RentalDocument>();
        public virtual ICollection<Room> Rooms { get; set; } = new List<Room>();
    }

    public class RentalImage : GuidIdCreated
    {
        public Guid RentalId { get; set; }
        public string ImageUrl { get; set; } = null!;
        public short DisplayOrder { get; set; } = 0;

        public virtual Rental Rental { get; set; } = null!;
    }

    public class RentalDocument : GuidIdTrackable
    {
        public Guid RentalId { get; set; }
        public DocumentTypeEnum DocumentType { get; set; }
        public string ImageUrl { get; set; } = null!;
        public CitizenCardStatusEnum Status { get; set; } = CitizenCardStatusEnum.PENDING;
        public string? Note { get; set; }

        public virtual Rental Rental { get; set; } = null!;
        public virtual ICollection<DocumentAccessLog> AccessLogs { get; set; } = new List<DocumentAccessLog>();
    }
}
