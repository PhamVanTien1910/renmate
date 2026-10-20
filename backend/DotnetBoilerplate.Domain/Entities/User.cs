using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;
using System.ComponentModel.DataAnnotations.Schema;

namespace DotnetBoilerplate.Domain.Entities
{
    public class User : GuidIdTrackable
    {
        public string Email { get; set; } = null!;
        public string PasswordHash { get; set; } = null!;
        public string FullName { get; set; } = null!;
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
        public string Gender { get; set; } = "OTHER";
        public short? BirthYear { get; set; }
        public UserRoleEnum Role { get; set; } = UserRoleEnum.TENANT;
        public UserStatusEnum Status { get; set; } = UserStatusEnum.ACTIVE;
        public bool IsVip { get; set; } = false;
        public DateTime? VipExpiresAt { get; set; }

        // Compatibility helpers for boilerplate services
        [NotMapped]
        public string Password
        {
            get => PasswordHash;
            set => PasswordHash = value;
        }

        [NotMapped]
        public bool IsActive
        {
            get => Status == UserStatusEnum.ACTIVE;
            set => Status = value ? UserStatusEnum.ACTIVE : UserStatusEnum.INACTIVE;
        }

        [NotMapped]
        public bool IsSuperUser
        {
            get => Role == UserRoleEnum.ADMIN;
            set { if (value) Role = UserRoleEnum.ADMIN; }
        }

        [NotMapped]
        public bool IsStaff
        {
            get => Role == UserRoleEnum.MODERATOR || Role == UserRoleEnum.ADMIN;
            set { if (value && Role != UserRoleEnum.ADMIN) Role = UserRoleEnum.MODERATOR; }
        }

        [NotMapped]
        public int RoleId
        {
            get => (int)Role + 1;
            set { }
        }

        // Navigation Properties
        public virtual ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
        public virtual ICollection<CitizenCardVerification> CitizenCardVerifications { get; set; } = new List<CitizenCardVerification>();
        public virtual LifestyleProfile? LifestyleProfile { get; set; }
        public virtual ICollection<UserInterest> UserInterests { get; set; } = new List<UserInterest>();
        public virtual ICollection<UserLanguage> UserLanguages { get; set; } = new List<UserLanguage>();
        public virtual UserPreference? Preference { get; set; }
        public virtual ICollection<RoommateMatch> RequestedMatches { get; set; } = new List<RoommateMatch>();
        public virtual ICollection<RoommateMatch> ReceivedMatches { get; set; } = new List<RoommateMatch>();
        public virtual ICollection<Rental> OwnedRentals { get; set; } = new List<Rental>();
        public virtual ICollection<FavoriteRoom> FavoriteRooms { get; set; } = new List<FavoriteRoom>();
        public virtual ICollection<Preorder> Preorders { get; set; } = new List<Preorder>();
        public virtual ICollection<RoomRentalPeriod> RentalPeriods { get; set; } = new List<RoomRentalPeriod>();
        public virtual Wallet? Wallet { get; set; }
        public virtual ICollection<PaymentOrder> PaymentOrders { get; set; } = new List<PaymentOrder>();
        public virtual ICollection<UserVipPurchase> VipPurchases { get; set; } = new List<UserVipPurchase>();
        public virtual ICollection<Feedback> Feedbacks { get; set; } = new List<Feedback>();
        public virtual ICollection<TenantReview> GivenTenantReviews { get; set; } = new List<TenantReview>();
        public virtual ICollection<TenantReview> ReceivedTenantReviews { get; set; } = new List<TenantReview>();
        public virtual ICollection<RoommateRating> GivenRoommateRatings { get; set; } = new List<RoommateRating>();
        public virtual ICollection<RoommateRating> ReceivedRoommateRatings { get; set; } = new List<RoommateRating>();
        public virtual ICollection<Report> Reports { get; set; } = new List<Report>();
        public virtual ICollection<UserWarning> Warnings { get; set; } = new List<UserWarning>();
        public virtual ICollection<BlogPost> BlogPosts { get; set; } = new List<BlogPost>();
        public virtual ICollection<Message> SentMessages { get; set; } = new List<Message>();
        public virtual ICollection<Message> ReceivedMessages { get; set; } = new List<Message>();
        public virtual ICollection<Notification> Notifications { get; set; } = new List<Notification>();
        public virtual ICollection<UserRoomInteraction> RoomInteractions { get; set; } = new List<UserRoomInteraction>();
    }
}
