using DotnetBoilerplate.Domain.Common;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Message : GuidIdCreated
    {
        public Guid SenderId { get; set; }
        public Guid ReceiverId { get; set; }
        public string Content { get; set; } = null!;
        public string MessageType { get; set; } = "TEXT";
        public string Status { get; set; } = "SENT";

        public virtual User Sender { get; set; } = null!;
        public virtual User Receiver { get; set; } = null!;
    }

    public class Notification : GuidIdCreated
    {
        public Guid UserId { get; set; }
        public string Type { get; set; } = null!;
        public string Title { get; set; } = null!;
        public string? Body { get; set; }
        public string Status { get; set; } = "UNREAD";
        public string? RelatedEntityType { get; set; }
        public Guid? RelatedEntityId { get; set; }

        public virtual User User { get; set; } = null!;
    }

    public class ClipVector : GuidIdCreated
    {
        public Guid RoomImageId { get; set; }
        public string Model { get; set; } = "CLIP";
        public string ModelVersion { get; set; } = "ViT-B/32";
        public int Dimensions { get; set; } = 512;

        public virtual RoomImage RoomImage { get; set; } = null!;
    }

    public class RoomTextEmbedding : GuidIdCreated
    {
        public Guid RoomId { get; set; }
        public string Content { get; set; } = null!;
        public string? Embedding { get; set; }

        public virtual Room Room { get; set; } = null!;
    }

    public class UserRoomInteraction : GuidIdCreated
    {
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public string InteractionType { get; set; } = null!;

        public virtual User User { get; set; } = null!;
        public virtual Room Room { get; set; } = null!;
    }

    public class SystemSetting : GuidIdTrackable
    {
        public string Key { get; set; } = null!;
        public string ValueJson { get; set; } = null!;
        public Guid? UpdatedBy { get; set; }

        public virtual User? Updater { get; set; }
    }
}
