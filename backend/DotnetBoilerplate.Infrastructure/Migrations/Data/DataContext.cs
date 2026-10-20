using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using System.Reflection.Emit;

namespace DotnetBoilerplate.Infrastructure.Migrations.Data
{
    public class DataContext : DbContext
    {
        public DataContext(DbContextOptions<DataContext> options) : base(options)
        { }

        // 1. User & Auth
        public DbSet<User> Users { get; set; } = null!;
        public DbSet<RefreshToken> RefreshTokens { get; set; } = null!;
        public DbSet<CitizenCardVerification> CitizenCardVerifications { get; set; } = null!;

        // 2. Lifestyle & Roommate Matching
        public DbSet<LifestyleProfile> LifestyleProfiles { get; set; } = null!;
        public DbSet<Interest> Interests { get; set; } = null!;
        public DbSet<UserInterest> UserInterests { get; set; } = null!;
        public DbSet<Language> Languages { get; set; } = null!;
        public DbSet<UserLanguage> UserLanguages { get; set; } = null!;
        public DbSet<UserPreference> UserPreferences { get; set; } = null!;
        public DbSet<UserPreferenceDistrict> UserPreferenceDistricts { get; set; } = null!;
        public DbSet<UserPreferenceAmenity> UserPreferenceAmenities { get; set; } = null!;
        public DbSet<RoommateMatch> RoommateMatches { get; set; } = null!;

        // 3. Properties, Rentals & Rooms
        public DbSet<Location> Locations { get; set; } = null!;
        public DbSet<Rental> Rentals { get; set; } = null!;
        public DbSet<RentalImage> RentalImages { get; set; } = null!;
        public DbSet<RentalDocument> RentalDocuments { get; set; } = null!;
        public DbSet<Room> Rooms { get; set; } = null!;
        public DbSet<RoomImage> RoomImages { get; set; } = null!;
        public DbSet<Amenity> Amenities { get; set; } = null!;
        public DbSet<RoomAmenity> RoomAmenities { get; set; } = null!;
        public DbSet<FavoriteRoom> FavoriteRooms { get; set; } = null!;

        // 4. Preorders & Rental Periods
        public DbSet<Preorder> Preorders { get; set; } = null!;
        public DbSet<RoomRentalPeriod> RoomRentalPeriods { get; set; } = null!;

        // 5. Wallets, Transactions & Finance
        public DbSet<Wallet> Wallets { get; set; } = null!;
        public DbSet<WalletTransaction> WalletTransactions { get; set; } = null!;
        public DbSet<PaymentOrder> PaymentOrders { get; set; } = null!;
        public DbSet<PlatformLedgerEntry> PlatformLedgerEntries { get; set; } = null!;

        // 6. VIP Packages
        public DbSet<VipPackage> VipPackages { get; set; } = null!;
        public DbSet<UserVipPurchase> UserVipPurchases { get; set; } = null!;

        // 7. Reviews & Ratings
        public DbSet<Feedback> Feedbacks { get; set; } = null!;
        public DbSet<TenantReview> TenantReviews { get; set; } = null!;
        public DbSet<RoommateRating> RoommateRatings { get; set; } = null!;

        // 8. Moderation & Reports
        public DbSet<Report> Reports { get; set; } = null!;
        public DbSet<ModerationQueue> ModerationQueues { get; set; } = null!;
        public DbSet<ModeratorLog> ModeratorLogs { get; set; } = null!;
        public DbSet<UserWarning> UserWarnings { get; set; } = null!;
        public DbSet<DocumentAccessLog> DocumentAccessLogs { get; set; } = null!;

        // 9. Blog
        public DbSet<BlogCategory> BlogCategories { get; set; } = null!;
        public DbSet<BlogPost> BlogPosts { get; set; } = null!;
        public DbSet<BlogTag> BlogTags { get; set; } = null!;
        public DbSet<BlogPostTag> BlogPostTags { get; set; } = null!;

        // 10. Chat, Notifications, AI & System
        public DbSet<Message> Messages { get; set; } = null!;
        public DbSet<Notification> Notifications { get; set; } = null!;
        public DbSet<ClipVector> ClipVectors { get; set; } = null!;
        public DbSet<RoomTextEmbedding> RoomTextEmbeddings { get; set; } = null!;
        public DbSet<UserRoomInteraction> UserRoomInteractions { get; set; } = null!;
        public DbSet<SystemSetting> SystemSettings { get; set; } = null!;

        // Legacy boilerplate entities
        public DbSet<Order> Orders { get; set; } = null!;
        public DbSet<PaymentMethod> PaymentMethods { get; set; } = null!;
        public DbSet<Role> Roles { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // ==================== 1. USERS & AUTH ====================
            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("users");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Email).HasMaxLength(255).IsRequired();
                entity.Property(e => e.PasswordHash).HasColumnName("password_hash").HasMaxLength(255).IsRequired();
                entity.Property(e => e.FullName).HasColumnName("full_name").HasMaxLength(100).IsRequired();
                entity.Property(e => e.Phone).HasMaxLength(20);
                entity.Property(e => e.AvatarUrl).HasColumnName("avatar_url").HasColumnType("text");
                entity.Property(e => e.Gender).HasMaxLength(20).HasDefaultValue("OTHER");
                entity.Property(e => e.BirthYear).HasColumnName("birth_year");
                entity.Property(e => e.Role).HasConversion<string>().HasMaxLength(30).HasDefaultValue(UserRoleEnum.TENANT).HasSentinel((UserRoleEnum)(-1));
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(UserStatusEnum.ACTIVE);
                entity.Property(e => e.IsVip).HasColumnName("is_vip").HasDefaultValue(false);
                entity.Property(e => e.VipExpiresAt).HasColumnName("vip_expires_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasIndex(e => e.Email, "idx_users_email").IsUnique();
                entity.HasIndex(e => e.Role, "idx_users_role");
            });

            modelBuilder.Entity<RefreshToken>(entity =>
            {
                entity.ToTable("refresh_tokens");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.TokenHash).HasColumnName("token_hash").HasMaxLength(128).IsRequired();
                entity.Property(e => e.IsRevoked).HasColumnName("is_revoked").HasDefaultValue(false);
                entity.Property(e => e.ExpiresAt).HasColumnName("expires_at").IsRequired();
                entity.Property(e => e.UserAgent).HasColumnName("user_agent").HasMaxLength(500);
                entity.Property(e => e.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.LastUsedAt).HasColumnName("last_used_at");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.RefreshTokens)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.UserId, "idx_refresh_tokens_user");
            });

            modelBuilder.Entity<CitizenCardVerification>(entity =>
            {
                entity.ToTable("citizen_card_verifications");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.CitizenCardNumber).HasColumnName("citizen_card_number").HasMaxLength(20).IsRequired();
                entity.Property(e => e.FrontImageUrl).HasColumnName("front_image_url").HasColumnType("text").IsRequired();
                entity.Property(e => e.BackImageUrl).HasColumnName("back_image_url").HasColumnType("text").IsRequired();
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(CitizenCardStatusEnum.PENDING);
                entity.Property(e => e.ReviewNote).HasColumnName("review_note").HasColumnType("text");
                entity.Property(e => e.SubmittedAt).HasColumnName("submitted_at").HasDefaultValueSql("now()");
                entity.Property(e => e.ReviewedAt).HasColumnName("reviewed_at");
                entity.Property(e => e.ReviewedBy).HasColumnName("reviewed_by");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.CitizenCardVerifications)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Reviewer)
                    .WithMany()
                    .HasForeignKey(e => e.ReviewedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => e.UserId, "idx_cccd_user");
                entity.HasIndex(e => e.Status, "idx_cccd_status");
            });

            // ==================== 2. LIFESTYLE & PREFERENCES ====================
            modelBuilder.Entity<LifestyleProfile>(entity =>
            {
                entity.ToTable("lifestyle_profiles");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.Smoking).HasDefaultValue(false);
                entity.Property(e => e.Drinking).HasDefaultValue(false);
                entity.Property(e => e.PetsAllowed).HasColumnName("pets_allowed").HasDefaultValue(false);
                entity.Property(e => e.WorkFromHome).HasColumnName("work_from_home").HasDefaultValue(false);
                entity.Property(e => e.SleepSchedule).HasColumnName("sleep_schedule").HasMaxLength(50);
                entity.Property(e => e.Bedtime).HasMaxLength(20);
                entity.Property(e => e.WakeTime).HasColumnName("wake_time").HasMaxLength(20);
                entity.Property(e => e.Cleanliness).HasMaxLength(50);
                entity.Property(e => e.NoiseTolerance).HasColumnName("noise_tolerance").HasMaxLength(50);
                entity.Property(e => e.CookingFrequency).HasColumnName("cooking_frequency").HasMaxLength(50);
                entity.Property(e => e.GuestFrequency).HasColumnName("guest_frequency").HasMaxLength(50);
                entity.Property(e => e.SocialLevel).HasColumnName("social_level").HasMaxLength(50);
                entity.Property(e => e.PersonalityType).HasColumnName("personality_type").HasMaxLength(20);
                entity.Property(e => e.OccupationType).HasColumnName("occupation_type").HasMaxLength(50);
                entity.Property(e => e.QuietHoursPreference).HasColumnName("quiet_hours_preference").HasMaxLength(50);
                entity.Property(e => e.TemperaturePreference).HasColumnName("temperature_preference").HasMaxLength(20);
                entity.Property(e => e.DealBreakers).HasColumnName("deal_breakers").HasColumnType("text");
                entity.Property(e => e.MoveInDate).HasColumnName("move_in_date");
                entity.Property(e => e.PreferredLeaseMonths).HasColumnName("preferred_lease_months");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithOne(u => u.LifestyleProfile)
                    .HasForeignKey<LifestyleProfile>(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.UserId).IsUnique();
            });

            modelBuilder.Entity<Interest>(entity =>
            {
                entity.ToTable("interests");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Category).HasMaxLength(50);
                entity.HasIndex(e => e.Name).IsUnique();
            });

            modelBuilder.Entity<UserInterest>(entity =>
            {
                entity.ToTable("user_interests");
                entity.HasKey(e => new { e.UserId, e.InterestId });
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.InterestId).HasColumnName("interest_id");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.UserInterests)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Interest)
                    .WithMany(i => i.UserInterests)
                    .HasForeignKey(e => e.InterestId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<Language>(entity =>
            {
                entity.ToTable("languages");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Code).HasMaxLength(10).IsRequired();
                entity.Property(e => e.Name).HasMaxLength(50).IsRequired();
                entity.HasIndex(e => e.Code).IsUnique();
            });

            modelBuilder.Entity<UserLanguage>(entity =>
            {
                entity.ToTable("user_languages");
                entity.HasKey(e => new { e.UserId, e.LanguageId });
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.LanguageId).HasColumnName("language_id");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.UserLanguages)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Language)
                    .WithMany(l => l.UserLanguages)
                    .HasForeignKey(e => e.LanguageId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<UserPreference>(entity =>
            {
                entity.ToTable("user_preferences");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.BudgetMin).HasColumnName("budget_min").HasColumnType("decimal(12,2)");
                entity.Property(e => e.BudgetMax).HasColumnName("budget_max").HasColumnType("decimal(12,2)");
                entity.Property(e => e.PreferredGender).HasColumnName("preferred_gender").HasMaxLength(20);
                entity.Property(e => e.PreferredRoommateAgeMin).HasColumnName("preferred_roommate_age_min");
                entity.Property(e => e.PreferredRoommateAgeMax).HasColumnName("preferred_roommate_age_max");
                entity.Property(e => e.RoomType).HasColumnName("room_type").HasConversion<string>().HasMaxLength(30);
                entity.Property(e => e.MaxDistanceKm).HasColumnName("max_distance_km").HasColumnType("decimal(6,2)");
                entity.Property(e => e.LifestyleMatchWeight).HasColumnName("lifestyle_match_weight").HasColumnType("decimal(3,2)").HasDefaultValue(0.70m);
                entity.Property(e => e.PetFriendly).HasColumnName("pet_friendly").HasDefaultValue(false);
                entity.Property(e => e.TransportNearby).HasColumnName("transport_nearby").HasDefaultValue(false);
                entity.Property(e => e.SafetyPriority).HasColumnName("safety_priority").HasDefaultValue(1);
                entity.Property(e => e.MoveInDateMin).HasColumnName("move_in_date_min");
                entity.Property(e => e.MoveInDateMax).HasColumnName("move_in_date_max");
                entity.Property(e => e.PreferredLeaseMonths).HasColumnName("preferred_lease_months");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithOne(u => u.Preference)
                    .HasForeignKey<UserPreference>(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.UserId).IsUnique();
            });

            modelBuilder.Entity<UserPreferenceDistrict>(entity =>
            {
                entity.ToTable("user_preference_districts");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.PreferenceId).HasColumnName("preference_id").IsRequired();
                entity.Property(e => e.City).HasMaxLength(100).IsRequired();
                entity.Property(e => e.District).HasMaxLength(100).IsRequired();

                entity.HasOne(e => e.Preference)
                    .WithMany(p => p.PreferredDistricts)
                    .HasForeignKey(e => e.PreferenceId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => new { e.PreferenceId, e.City, e.District }).IsUnique();
            });

            modelBuilder.Entity<UserPreferenceAmenity>(entity =>
            {
                entity.ToTable("user_preference_amenities");
                entity.HasKey(e => new { e.PreferenceId, e.AmenityId });
                entity.Property(e => e.PreferenceId).HasColumnName("preference_id");
                entity.Property(e => e.AmenityId).HasColumnName("amenity_id");
                entity.Property(e => e.IsMustHave).HasColumnName("is_must_have").HasDefaultValue(false);

                entity.HasOne(e => e.Preference)
                    .WithMany(p => p.PreferredAmenities)
                    .HasForeignKey(e => e.PreferenceId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Amenity)
                    .WithMany(a => a.UserPreferenceAmenities)
                    .HasForeignKey(e => e.AmenityId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<RoommateMatch>(entity =>
            {
                entity.ToTable("roommate_matches");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RequesterId).HasColumnName("requester_id").IsRequired();
                entity.Property(e => e.TargetId).HasColumnName("target_id").IsRequired();
                entity.Property(e => e.CompatibilityScore).HasColumnName("compatibility_score").HasColumnType("decimal(5,2)");
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(MatchStatusEnum.PENDING);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Requester)
                    .WithMany(u => u.RequestedMatches)
                    .HasForeignKey(e => e.RequesterId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Target)
                    .WithMany(u => u.ReceivedMatches)
                    .HasForeignKey(e => e.TargetId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => new { e.RequesterId, e.TargetId }).IsUnique();
            });

            // ==================== 3. PROPERTIES, RENTALS & ROOMS ====================
            modelBuilder.Entity<Location>(entity =>
            {
                entity.ToTable("locations");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Address).HasColumnType("text").IsRequired();
                entity.Property(e => e.District).HasMaxLength(100).IsRequired();
                entity.Property(e => e.City).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Latitude).HasColumnName("latitude");
                entity.Property(e => e.Longitude).HasColumnName("longitude");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasIndex(e => new { e.City, e.District }, "idx_locations_city_district");
            });

            modelBuilder.Entity<Rental>(entity =>
            {
                entity.ToTable("rentals");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.OwnerId).HasColumnName("owner_id").IsRequired();
                entity.Property(e => e.LocationId).HasColumnName("location_id").IsRequired();
                entity.Property(e => e.Title).HasMaxLength(200).IsRequired();
                entity.Property(e => e.Summary).HasMaxLength(500);
                entity.Property(e => e.Description).HasColumnType("text");
                entity.Property(e => e.PropertyType).HasColumnName("property_type").HasConversion<string>().HasMaxLength(30).HasDefaultValue(PropertyTypeEnum.boarding_house);
                entity.Property(e => e.AvailableRooms).HasColumnName("available_rooms").HasDefaultValue(0);
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(RentalStatusEnum.PENDING).HasSentinel((RentalStatusEnum)(-1));
                entity.Property(e => e.ModeratedBy).HasColumnName("moderated_by");
                entity.Property(e => e.ModeratedAt).HasColumnName("moderated_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Owner)
                    .WithMany(u => u.OwnedRentals)
                    .HasForeignKey(e => e.OwnerId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Location)
                    .WithMany(l => l.Rentals)
                    .HasForeignKey(e => e.LocationId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Moderator)
                    .WithMany()
                    .HasForeignKey(e => e.ModeratedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => e.OwnerId, "idx_rentals_owner");
                entity.HasIndex(e => e.Status, "idx_rentals_status");
                entity.HasIndex(e => e.LocationId, "idx_rentals_location");
            });

            modelBuilder.Entity<RentalImage>(entity =>
            {
                entity.ToTable("rental_images");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RentalId).HasColumnName("rental_id").IsRequired();
                entity.Property(e => e.ImageUrl).HasColumnName("image_url").HasColumnType("text").IsRequired();
                entity.Property(e => e.DisplayOrder).HasColumnName("display_order").HasDefaultValue((short)0);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Rental)
                    .WithMany(r => r.Images)
                    .HasForeignKey(e => e.RentalId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<RentalDocument>(entity =>
            {
                entity.ToTable("rental_documents");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RentalId).HasColumnName("rental_id").IsRequired();
                entity.Property(e => e.DocumentType).HasColumnName("document_type").HasConversion<string>().HasMaxLength(30);
                entity.Property(e => e.ImageUrl).HasColumnName("image_url").HasColumnType("text").IsRequired();
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(CitizenCardStatusEnum.PENDING);
                entity.Property(e => e.Note).HasColumnType("text");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Rental)
                    .WithMany(r => r.Documents)
                    .HasForeignKey(e => e.RentalId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.RentalId, "idx_rental_docs_rental");
                entity.HasIndex(e => e.Status, "idx_rental_docs_status");
            });

            modelBuilder.Entity<Room>(entity =>
            {
                entity.ToTable("rooms");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RentalId).HasColumnName("rental_id").IsRequired();
                entity.Property(e => e.RoomName).HasColumnName("room_name").HasMaxLength(100).IsRequired();
                entity.Property(e => e.Title).HasMaxLength(200).IsRequired();
                entity.Property(e => e.Description).HasColumnType("text");
                entity.Property(e => e.RoomType).HasColumnName("room_type").HasConversion<string>().HasMaxLength(30).HasDefaultValue(RoomTypeEnum.PRIVATE);
                entity.Property(e => e.Price).HasColumnType("decimal(12,2)").IsRequired();
                entity.Property(e => e.SizeM2).HasColumnName("size_m2").HasColumnType("decimal(8,2)");
                entity.Property(e => e.MaxOccupants).HasColumnName("max_occupants").HasDefaultValue(1);
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(RoomStatusEnum.PENDING);
                entity.Property(e => e.SearchCount).HasColumnName("search_count").HasDefaultValue(0);
                entity.Property(e => e.ModeratedBy).HasColumnName("moderated_by");
                entity.Property(e => e.ModeratedAt).HasColumnName("moderated_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Rental)
                    .WithMany(r => r.Rooms)
                    .HasForeignKey(e => e.RentalId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Moderator)
                    .WithMany()
                    .HasForeignKey(e => e.ModeratedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => e.RentalId, "idx_rooms_rental");
                entity.HasIndex(e => e.Status, "idx_rooms_status");
                entity.HasIndex(e => e.Price, "idx_rooms_price");
            });

            modelBuilder.Entity<RoomImage>(entity =>
            {
                entity.ToTable("room_images");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RoomId).HasColumnName("room_id").IsRequired();
                entity.Property(e => e.ImageUrl).HasColumnName("image_url").HasColumnType("text").IsRequired();
                entity.Property(e => e.IsPrimary).HasColumnName("is_primary").HasDefaultValue(false);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Room)
                    .WithMany(r => r.Images)
                    .HasForeignKey(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.RoomId, "idx_room_images_room");
            });

            modelBuilder.Entity<Amenity>(entity =>
            {
                entity.ToTable("amenities");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Icon).HasMaxLength(100);
                entity.HasIndex(e => e.Name).IsUnique();
            });

            modelBuilder.Entity<RoomAmenity>(entity =>
            {
                entity.ToTable("room_amenities");
                entity.HasKey(e => new { e.RoomId, e.AmenityId });
                entity.Property(e => e.RoomId).HasColumnName("room_id");
                entity.Property(e => e.AmenityId).HasColumnName("amenity_id");

                entity.HasOne(e => e.Room)
                    .WithMany(r => r.Amenities)
                    .HasForeignKey(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Amenity)
                    .WithMany(a => a.RoomAmenities)
                    .HasForeignKey(e => e.AmenityId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<FavoriteRoom>(entity =>
            {
                entity.ToTable("favorite_rooms");
                entity.HasKey(e => new { e.UserId, e.RoomId });
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.RoomId).HasColumnName("room_id");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.FavoriteRooms)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Room)
                    .WithMany(r => r.FavoritedByUsers)
                    .HasForeignKey(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // ==================== 4. PREORDERS & RENTAL PERIODS ====================
            modelBuilder.Entity<Preorder>(entity =>
            {
                entity.ToTable("preorders");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.RoomId).HasColumnName("room_id").IsRequired();
                entity.Property(e => e.DepositAmount).HasColumnName("deposit_amount").HasColumnType("decimal(12,2)").IsRequired();
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(PreorderStatusEnum.PENDING);
                entity.Property(e => e.PaymentStatus).HasColumnName("payment_status").HasConversion<string>().HasMaxLength(30).HasDefaultValue(PreorderPaymentEnum.UNPAID);
                entity.Property(e => e.CancelReason).HasColumnName("cancel_reason").HasMaxLength(255);
                entity.Property(e => e.RefundStatus).HasColumnName("refund_status").HasConversion<string>().HasMaxLength(30).HasDefaultValue(PreorderRefundEnum.NOT_APPLICABLE);
                entity.Property(e => e.RefundAmount).HasColumnName("refund_amount").HasColumnType("decimal(12,2)").HasDefaultValue(0m);
                entity.Property(e => e.RefundedAt).HasColumnName("refunded_at");
                entity.Property(e => e.CommissionRateBps).HasColumnName("commission_rate_bps").HasDefaultValue(500);
                entity.Property(e => e.PlatformFeeAmount).HasColumnName("platform_fee_amount").HasColumnType("decimal(12,2)").HasDefaultValue(0m);
                entity.Property(e => e.LandlordPayoutAmount).HasColumnName("landlord_payout_amount").HasColumnType("decimal(12,2)").HasDefaultValue(0m);
                entity.Property(e => e.PayoutAt).HasColumnName("payout_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.Preorders)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Room)
                    .WithMany(r => r.Preorders)
                    .HasForeignKey(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => e.UserId, "idx_preorders_user");
                entity.HasIndex(e => e.RoomId, "idx_preorders_room");
                entity.HasIndex(e => e.Status, "idx_preorders_status");
            });

            modelBuilder.Entity<RoomRentalPeriod>(entity =>
            {
                entity.ToTable("room_rental_periods");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RoomId).HasColumnName("room_id").IsRequired();
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.PreorderId).HasColumnName("preorder_id");
                entity.Property(e => e.StartDate).HasColumnName("start_date").IsRequired();
                entity.Property(e => e.EndDate).HasColumnName("end_date");
                entity.Property(e => e.ActualPrice).HasColumnName("actual_price").HasColumnType("decimal(12,2)").IsRequired();
                entity.Property(e => e.Deposit).HasColumnType("decimal(12,2)").HasDefaultValue(0m);
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(RentalPeriodStatusEnum.ACTIVE);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Room)
                    .WithMany(r => r.RentalPeriods)
                    .HasForeignKey(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.User)
                    .WithMany(u => u.RentalPeriods)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Preorder)
                    .WithOne(p => p.RentalPeriod)
                    .HasForeignKey<RoomRentalPeriod>(e => e.PreorderId)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => e.RoomId, "idx_rental_periods_room");
                entity.HasIndex(e => e.UserId, "idx_rental_periods_user");
                entity.HasIndex(e => e.Status, "idx_rental_periods_status");
                entity.HasIndex(e => e.PreorderId).IsUnique();
            });

            // ==================== 5. WALLET & FINANCE ====================
            modelBuilder.Entity<Wallet>(entity =>
            {
                entity.ToTable("wallets");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.Balance).HasColumnType("decimal(14,2)").HasDefaultValue(0m);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithOne(u => u.Wallet)
                    .HasForeignKey<Wallet>(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.UserId).IsUnique();
            });

            modelBuilder.Entity<WalletTransaction>(entity =>
            {
                entity.ToTable("wallet_transactions");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.WalletId).HasColumnName("wallet_id").IsRequired();
                entity.Property(e => e.TransactionType).HasColumnName("transaction_type").HasConversion<string>().HasMaxLength(30);
                entity.Property(e => e.Amount).HasColumnType("decimal(14,2)").IsRequired();
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(TransactionStatusEnum.PENDING);
                entity.Property(e => e.Description).HasColumnType("text");
                entity.Property(e => e.RefType).HasColumnName("ref_type").HasMaxLength(50);
                entity.Property(e => e.RefId).HasColumnName("ref_id");
                entity.Property(e => e.RefundForTxnId).HasColumnName("refund_for_txn_id");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Wallet)
                    .WithMany(w => w.Transactions)
                    .HasForeignKey(e => e.WalletId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.RefundForTxn)
                    .WithMany(w => w.ChildRefundTxns)
                    .HasForeignKey(e => e.RefundForTxnId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => e.WalletId, "idx_wallet_tx_wallet");
                entity.HasIndex(e => e.Status, "idx_wallet_tx_status");
            });

            modelBuilder.Entity<PaymentOrder>(entity =>
            {
                entity.ToTable("payment_orders");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.OrderCode).HasColumnName("order_code").HasMaxLength(50).IsRequired();
                entity.Property(e => e.Amount).HasColumnType("decimal(14,2)").IsRequired();
                entity.Property(e => e.Purpose).HasConversion<string>().HasMaxLength(50);
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(TransactionStatusEnum.PENDING);
                entity.Property(e => e.RefType).HasColumnName("ref_type").HasMaxLength(50);
                entity.Property(e => e.RefId).HasColumnName("ref_id");
                entity.Property(e => e.TransactionNo).HasColumnName("transaction_no").HasMaxLength(100);
                entity.Property(e => e.BankCode).HasColumnName("bank_code").HasMaxLength(30);
                entity.Property(e => e.PaidAt).HasColumnName("paid_at");
                entity.Property(e => e.RawIpnPayload).HasColumnName("raw_ipn_payload").HasColumnType("text");
                entity.Property(e => e.RefundStatus).HasColumnName("refund_status").HasMaxLength(30).HasDefaultValue("NOT_REQUESTED");
                entity.Property(e => e.RefundAmount).HasColumnName("refund_amount").HasColumnType("decimal(14,2)");
                entity.Property(e => e.RefundReason).HasColumnName("refund_reason").HasMaxLength(255);
                entity.Property(e => e.RefundRequestedBy).HasColumnName("refund_requested_by");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.PaymentOrders)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.RefundRequester)
                    .WithMany()
                    .HasForeignKey(e => e.RefundRequestedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => e.OrderCode, "idx_payment_orders_code").IsUnique();
                entity.HasIndex(e => e.UserId, "idx_payment_orders_user");
            });

            modelBuilder.Entity<PlatformLedgerEntry>(entity =>
            {
                entity.ToTable("platform_ledger_entries");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.EntryType).HasColumnName("entry_type").HasMaxLength(50).IsRequired();
                entity.Property(e => e.Amount).HasColumnType("decimal(14,2)").IsRequired();
                entity.Property(e => e.RefType).HasColumnName("ref_type").HasMaxLength(50).IsRequired();
                entity.Property(e => e.RefId).HasColumnName("ref_id").IsRequired();
                entity.Property(e => e.CreatedBy).HasColumnName("created_by");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Creator)
                    .WithMany()
                    .HasForeignKey(e => e.CreatedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => new { e.EntryType, e.RefType, e.RefId }, "uq_ledger_idempotency").IsUnique();
            });

            // ==================== 6. VIP PACKAGES ====================
            modelBuilder.Entity<VipPackage>(entity =>
            {
                entity.ToTable("vip_packages");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
                entity.Property(e => e.DurationDays).HasColumnName("duration_days").IsRequired();
                entity.Property(e => e.Price).HasColumnType("decimal(12,2)").IsRequired();
                entity.Property(e => e.Description).HasColumnType("text");
                entity.Property(e => e.TargetRole).HasColumnName("target_role").HasConversion<string>().HasMaxLength(30).IsRequired();
                entity.Property(e => e.IsActive).HasColumnName("is_active").HasDefaultValue(true);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
            });

            modelBuilder.Entity<UserVipPurchase>(entity =>
            {
                entity.ToTable("user_vip_purchases");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.PackageId).HasColumnName("package_id").IsRequired();
                entity.Property(e => e.PricePaid).HasColumnName("price_paid").HasColumnType("decimal(12,2)").IsRequired();
                entity.Property(e => e.StartDate).HasColumnName("start_date").IsRequired();
                entity.Property(e => e.EndDate).HasColumnName("end_date").IsRequired();
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.VipPurchases)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Package)
                    .WithMany(p => p.Purchases)
                    .HasForeignKey(e => e.PackageId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => e.UserId, "idx_vip_purchases_user");
                entity.HasIndex(e => e.EndDate, "idx_vip_purchases_end");
            });

            // ==================== 7. REVIEWS & RATINGS ====================
            modelBuilder.Entity<Feedback>(entity =>
            {
                entity.ToTable("feedback");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RentalPeriodId).HasColumnName("rental_period_id");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.RoomId).HasColumnName("room_id").IsRequired();
                entity.Property(e => e.Rating).IsRequired();
                entity.Property(e => e.CleanlinessRating).HasColumnName("cleanliness_rating");
                entity.Property(e => e.LocationRating).HasColumnName("location_rating");
                entity.Property(e => e.ValueRating).HasColumnName("value_rating");
                entity.Property(e => e.LandlordRating).HasColumnName("landlord_rating");
                entity.Property(e => e.Comment).HasColumnType("text");
                entity.Property(e => e.LandlordReply).HasColumnName("landlord_reply").HasColumnType("text");
                entity.Property(e => e.RepliedAt).HasColumnName("replied_at");
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(ReviewStatusEnum.PENDING);
                entity.Property(e => e.ReviewedBy).HasColumnName("reviewed_by");
                entity.Property(e => e.ModeratorNote).HasColumnName("moderator_note").HasColumnType("text");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.RentalPeriod)
                    .WithMany(rp => rp.Feedbacks)
                    .HasForeignKey(e => e.RentalPeriodId)
                    .IsRequired(false)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.User)
                    .WithMany(u => u.Feedbacks)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Room)
                    .WithMany(r => r.Feedbacks)
                    .HasForeignKey(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Reviewer)
                    .WithMany()
                    .HasForeignKey(e => e.ReviewedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => new { e.UserId, e.RentalPeriodId }, "uq_feedback_user_period").IsUnique();
                entity.HasIndex(e => e.RoomId, "idx_feedback_room");
                entity.HasIndex(e => e.Status, "idx_feedback_status");
            });

            modelBuilder.Entity<TenantReview>(entity =>
            {
                entity.ToTable("tenant_reviews");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RentalPeriodId).HasColumnName("rental_period_id").IsRequired();
                entity.Property(e => e.ReviewerId).HasColumnName("reviewer_id").IsRequired();
                entity.Property(e => e.RevieweeId).HasColumnName("reviewee_id").IsRequired();
                entity.Property(e => e.Rating).IsRequired();
                entity.Property(e => e.PaymentPunctualityRating).HasColumnName("payment_punctuality_rating");
                entity.Property(e => e.PropertyCareRating).HasColumnName("property_care_rating");
                entity.Property(e => e.CommunicationRating).HasColumnName("communication_rating");
                entity.Property(e => e.Comment).HasColumnType("text");
                entity.Property(e => e.TenantReply).HasColumnName("tenant_reply").HasColumnType("text");
                entity.Property(e => e.RepliedAt).HasColumnName("replied_at");
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(ReviewStatusEnum.PENDING);
                entity.Property(e => e.ReviewedBy).HasColumnName("reviewed_by");
                entity.Property(e => e.ModeratorNote).HasColumnName("moderator_note").HasColumnType("text");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.RentalPeriod)
                    .WithMany(rp => rp.TenantReviews)
                    .HasForeignKey(e => e.RentalPeriodId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Reviewer)
                    .WithMany(u => u.GivenTenantReviews)
                    .HasForeignKey(e => e.ReviewerId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Reviewee)
                    .WithMany(u => u.ReceivedTenantReviews)
                    .HasForeignKey(e => e.RevieweeId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Moderator)
                    .WithMany()
                    .HasForeignKey(e => e.ReviewedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => new { e.ReviewerId, e.RentalPeriodId }, "uq_tenant_reviews_reviewer_period").IsUnique();
                entity.HasIndex(e => e.RevieweeId, "idx_tenant_reviews_reviewee");
            });

            modelBuilder.Entity<RoommateRating>(entity =>
            {
                entity.ToTable("roommate_ratings");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RentalPeriodId).HasColumnName("rental_period_id").IsRequired();
                entity.Property(e => e.ReviewerId).HasColumnName("reviewer_id").IsRequired();
                entity.Property(e => e.TargetId).HasColumnName("target_id").IsRequired();
                entity.Property(e => e.OverallRating).HasColumnName("overall_rating").IsRequired();
                entity.Property(e => e.Comment).HasColumnType("text");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.RentalPeriod)
                    .WithMany(rp => rp.RoommateRatings)
                    .HasForeignKey(e => e.RentalPeriodId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Reviewer)
                    .WithMany(u => u.GivenRoommateRatings)
                    .HasForeignKey(e => e.ReviewerId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Target)
                    .WithMany(u => u.ReceivedRoommateRatings)
                    .HasForeignKey(e => e.TargetId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => new { e.ReviewerId, e.TargetId, e.RentalPeriodId }).IsUnique();
            });

            // ==================== 8. MODERATION & REPORTS ====================
            modelBuilder.Entity<Report>(entity =>
            {
                entity.ToTable("reports");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.ReporterId).HasColumnName("reporter_id").IsRequired();
                entity.Property(e => e.TargetType).HasColumnName("target_type").HasConversion<string>().HasMaxLength(30).IsRequired();
                entity.Property(e => e.TargetId).HasColumnName("target_id").IsRequired();
                entity.Property(e => e.Reason).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Description).HasColumnType("text");
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(ReportStatusEnum.PENDING);
                entity.Property(e => e.ReviewedBy).HasColumnName("reviewed_by");
                entity.Property(e => e.ModeratorNote).HasColumnName("moderator_note").HasColumnType("text");
                entity.Property(e => e.ReviewedAt).HasColumnName("reviewed_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Reporter)
                    .WithMany(u => u.Reports)
                    .HasForeignKey(e => e.ReporterId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Reviewer)
                    .WithMany()
                    .HasForeignKey(e => e.ReviewedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => new { e.ReporterId, e.TargetType, e.TargetId }).IsUnique();
                entity.HasIndex(e => e.Status, "idx_reports_status");
            });

            modelBuilder.Entity<ModerationQueue>(entity =>
            {
                entity.ToTable("moderation_queue");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.TargetType).HasColumnName("target_type").HasMaxLength(30).IsRequired();
                entity.Property(e => e.TargetId).HasColumnName("target_id").IsRequired();
                entity.Property(e => e.Priority).HasMaxLength(20).HasDefaultValue("NORMAL");
                entity.Property(e => e.Category).HasMaxLength(50).IsRequired();
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(QueueStatusEnum.OPEN);
                entity.Property(e => e.AssignedTo).HasColumnName("assigned_to");
                entity.Property(e => e.AssignedAt).HasColumnName("assigned_at");
                entity.Property(e => e.DueBy).HasColumnName("due_by");
                entity.Property(e => e.ResolvedAt).HasColumnName("resolved_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Assignee)
                    .WithMany()
                    .HasForeignKey(e => e.AssignedTo)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => new { e.Status, e.Priority }, "idx_mod_queue_status_prio");
                entity.HasIndex(e => e.AssignedTo, "idx_mod_queue_assigned");
            });

            modelBuilder.Entity<ModeratorLog>(entity =>
            {
                entity.ToTable("moderator_logs");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.ModeratorId).HasColumnName("moderator_id").IsRequired();
                entity.Property(e => e.TargetType).HasColumnName("target_type").HasMaxLength(30).IsRequired();
                entity.Property(e => e.TargetId).HasColumnName("target_id").IsRequired();
                entity.Property(e => e.Action).HasMaxLength(50).IsRequired();
                entity.Property(e => e.PreviousStatus).HasColumnName("previous_status").HasMaxLength(30);
                entity.Property(e => e.NewStatus).HasColumnName("new_status").HasMaxLength(30);
                entity.Property(e => e.Reason).HasColumnType("text");
                entity.Property(e => e.Metadata).HasColumnType("text");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Moderator)
                    .WithMany()
                    .HasForeignKey(e => e.ModeratorId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => e.ModeratorId, "idx_mod_logs_moderator");
                entity.HasIndex(e => e.CreatedAt, "idx_mod_logs_created");
            });

            modelBuilder.Entity<UserWarning>(entity =>
            {
                entity.ToTable("user_warnings");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.IssuedBy).HasColumnName("issued_by").IsRequired();
                entity.Property(e => e.Level).HasMaxLength(30).HasDefaultValue("WARNING");
                entity.Property(e => e.Reason).HasColumnType("text").IsRequired();
                entity.Property(e => e.ExpiresAt).HasColumnName("expires_at");
                entity.Property(e => e.Acknowledged).HasDefaultValue(false);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.Warnings)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Issuer)
                    .WithMany()
                    .HasForeignKey(e => e.IssuedBy)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => e.UserId, "idx_user_warnings_user");
            });

            modelBuilder.Entity<DocumentAccessLog>(entity =>
            {
                entity.ToTable("document_access_logs");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.DocumentId).HasColumnName("document_id").IsRequired();
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.Action).HasMaxLength(50).IsRequired();
                entity.Property(e => e.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
                entity.Property(e => e.AccessedAt).HasColumnName("accessed_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Document)
                    .WithMany(d => d.AccessLogs)
                    .HasForeignKey(e => e.DocumentId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.User)
                    .WithMany()
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => e.DocumentId, "idx_doc_access_doc");
                entity.HasIndex(e => e.UserId, "idx_doc_access_user");
            });

            // ==================== 9. BLOG ====================
            modelBuilder.Entity<BlogCategory>(entity =>
            {
                entity.ToTable("blog_categories");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Name).HasMaxLength(120).IsRequired();
                entity.Property(e => e.Slug).HasMaxLength(150).IsRequired();
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasIndex(e => e.Name).IsUnique();
                entity.HasIndex(e => e.Slug).IsUnique();
            });

            modelBuilder.Entity<BlogPost>(entity =>
            {
                entity.ToTable("blog_posts");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Title).HasMaxLength(200).IsRequired();
                entity.Property(e => e.Slug).HasMaxLength(220).IsRequired();
                entity.Property(e => e.Excerpt).HasMaxLength(500);
                entity.Property(e => e.Content).HasColumnType("text").IsRequired();
                entity.Property(e => e.CoverImageUrl).HasColumnName("cover_image_url").HasColumnType("text");
                entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(30).HasDefaultValue(BlogPostStatusEnum.DRAFT);
                entity.Property(e => e.AuthorId).HasColumnName("author_id").IsRequired();
                entity.Property(e => e.CategoryId).HasColumnName("category_id");
                entity.Property(e => e.PublishedAt).HasColumnName("published_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Author)
                    .WithMany(u => u.BlogPosts)
                    .HasForeignKey(e => e.AuthorId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Category)
                    .WithMany(c => c.Posts)
                    .HasForeignKey(e => e.CategoryId)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => e.Slug).IsUnique();
                entity.HasIndex(e => new { e.Status, e.PublishedAt }, "idx_blog_posts_pub");
                entity.HasIndex(e => e.CategoryId, "idx_blog_posts_cat");
            });

            modelBuilder.Entity<BlogTag>(entity =>
            {
                entity.ToTable("blog_tags");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Name).HasMaxLength(120).IsRequired();
                entity.Property(e => e.Slug).HasMaxLength(150).IsRequired();

                entity.HasIndex(e => e.Name).IsUnique();
                entity.HasIndex(e => e.Slug).IsUnique();
            });

            modelBuilder.Entity<BlogPostTag>(entity =>
            {
                entity.ToTable("blog_post_tags");
                entity.HasKey(e => new { e.PostId, e.TagId });
                entity.Property(e => e.PostId).HasColumnName("post_id");
                entity.Property(e => e.TagId).HasColumnName("tag_id");

                entity.HasOne(e => e.Post)
                    .WithMany(p => p.PostTags)
                    .HasForeignKey(e => e.PostId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Tag)
                    .WithMany(t => t.PostTags)
                    .HasForeignKey(e => e.TagId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // ==================== 10. COMMUNICATIONS, AI & SETTINGS ====================
            modelBuilder.Entity<Message>(entity =>
            {
                entity.ToTable("messages");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.SenderId).HasColumnName("sender_id").IsRequired();
                entity.Property(e => e.ReceiverId).HasColumnName("receiver_id").IsRequired();
                entity.Property(e => e.Content).HasColumnType("text").IsRequired();
                entity.Property(e => e.MessageType).HasColumnName("message_type").HasMaxLength(20).HasDefaultValue("TEXT");
                entity.Property(e => e.Status).HasMaxLength(20).HasDefaultValue("SENT");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Sender)
                    .WithMany(u => u.SentMessages)
                    .HasForeignKey(e => e.SenderId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Receiver)
                    .WithMany(u => u.ReceivedMessages)
                    .HasForeignKey(e => e.ReceiverId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(e => e.ReceiverId, "idx_messages_receiver");
                entity.HasIndex(e => new { e.SenderId, e.ReceiverId }, "idx_messages_thread");
            });

            modelBuilder.Entity<Notification>(entity =>
            {
                entity.ToTable("notifications");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.Type).HasMaxLength(50).IsRequired();
                entity.Property(e => e.Title).HasMaxLength(200).IsRequired();
                entity.Property(e => e.Body).HasColumnType("text");
                entity.Property(e => e.Status).HasMaxLength(20).HasDefaultValue("UNREAD");
                entity.Property(e => e.RelatedEntityType).HasColumnName("related_entity_type").HasMaxLength(50);
                entity.Property(e => e.RelatedEntityId).HasColumnName("related_entity_id");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.Notifications)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.UserId, "idx_notifications_user");
            });

            modelBuilder.Entity<ClipVector>(entity =>
            {
                entity.ToTable("clip_vectors");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RoomImageId).HasColumnName("room_image_id").IsRequired();
                entity.Property(e => e.Model).HasMaxLength(50).HasDefaultValue("CLIP");
                entity.Property(e => e.ModelVersion).HasColumnName("model_version").HasMaxLength(50).HasDefaultValue("ViT-B/32");
                entity.Property(e => e.Dimensions).HasDefaultValue(512);
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.RoomImage)
                    .WithMany(ri => ri.ClipVectors)
                    .HasForeignKey(e => e.RoomImageId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<RoomTextEmbedding>(entity =>
            {
                entity.ToTable("room_text_embeddings");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.RoomId).HasColumnName("room_id").IsRequired();
                entity.Property(e => e.Content).HasColumnType("text").IsRequired();
                entity.Property(e => e.Embedding).HasColumnType("text");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Room)
                    .WithOne(r => r.TextEmbedding)
                    .HasForeignKey<RoomTextEmbedding>(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => e.RoomId).IsUnique();
            });

            modelBuilder.Entity<UserRoomInteraction>(entity =>
            {
                entity.ToTable("user_room_interactions");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
                entity.Property(e => e.RoomId).HasColumnName("room_id").IsRequired();
                entity.Property(e => e.InteractionType).HasColumnName("interaction_type").HasMaxLength(50).IsRequired();
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.User)
                    .WithMany(u => u.RoomInteractions)
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Room)
                    .WithMany(r => r.Interactions)
                    .HasForeignKey(e => e.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(e => new { e.UserId, e.RoomId }, "idx_interactions_user_room");
                entity.HasIndex(e => e.InteractionType, "idx_interactions_type");
            });

            modelBuilder.Entity<SystemSetting>(entity =>
            {
                entity.ToTable("system_settings");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasDefaultValueSql("gen_random_uuid()");
                entity.Property(e => e.Key).HasMaxLength(100).IsRequired();
                entity.Property(e => e.ValueJson).HasColumnName("value_json").HasColumnType("text").IsRequired();
                entity.Property(e => e.UpdatedBy).HasColumnName("updated_by");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

                entity.HasOne(e => e.Updater)
                    .WithMany()
                    .HasForeignKey(e => e.UpdatedBy)
                    .OnDelete(DeleteBehavior.SetNull);

                entity.HasIndex(e => e.Key).IsUnique();
            });

            // ==================== LEGACY BOILERPLATE SEEDING & TABLES ====================
            modelBuilder.Entity<Order>(entity =>
            {
                entity.ToTable("orders");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.CustomerName).HasColumnName("customer_name");
                entity.Property(e => e.CustomerPhone).HasColumnName("customer_phone");
                entity.Property(e => e.Amount).HasColumnName("amount").HasColumnType("decimal(18,2)");
                entity.Property(e => e.Currency).HasColumnName("currency");
                entity.Property(e => e.Status).HasColumnName("status");
                entity.Property(e => e.PaymentMethodId).HasColumnName("payment_method_id");
                entity.Property(e => e.PaymentOrderId).HasColumnName("payment_order_id").IsRequired(false);
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");

                entity.HasOne(o => o.PaymentMethod)
                    .WithMany()
                    .HasForeignKey(o => o.PaymentMethodId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<PaymentMethod>(entity =>
            {
                entity.ToTable("payment_methods");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Name).HasColumnName("name");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
            });

            modelBuilder.Entity<Role>(entity =>
            {
                entity.ToTable("roles_role");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Name).HasColumnName("name");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
            });
        }
    }
}
