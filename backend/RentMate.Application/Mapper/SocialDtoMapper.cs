using RentMate.Application.Dtos;
using RentMate.Domain.Entities;

namespace RentMate.Application.Mapper
{
    // Entity → DTO mappings for messages, tenant reviews and roommate search.
    public static class SocialDtoMapper
    {
        // ---------- Messages ----------

        public static ChatPeerDto ToChatPeerDto(this User user)
        {
            return new ChatPeerDto
            {
                Id = user.Id,
                FullName = user.FullName,
                AvatarUrl = user.AvatarUrl
            };
        }

        public static ChatMessageDto ToChatMessageDto(this Message message, Guid currentUserId, User? sender = null)
        {
            sender ??= message.Sender;
            return new ChatMessageDto
            {
                Id = message.Id,
                SenderId = message.SenderId,
                ReceiverId = message.ReceiverId,
                Content = message.Content,
                MessageType = message.MessageType,
                Status = message.Status,
                CreatedAt = DateTime.SpecifyKind(message.CreatedAt, DateTimeKind.Utc),
                IsFromMe = message.SenderId == currentUserId,
                Sender = sender?.ToChatPeerDto()
            };
        }

        public static ChatLastMessageDto ToChatLastMessageDto(this Message message, Guid currentUserId)
        {
            return new ChatLastMessageDto
            {
                Id = message.Id,
                Content = message.Content,
                CreatedAt = DateTime.SpecifyKind(message.CreatedAt, DateTimeKind.Utc),
                IsFromMe = message.SenderId == currentUserId
            };
        }

        // ---------- Tenant reviews ----------

        public static TenantReviewUserDto ToTenantReviewUserDto(this User user)
        {
            return new TenantReviewUserDto
            {
                Id = user.Id,
                FullName = user.FullName,
                AvatarUrl = user.AvatarUrl
            };
        }

        public static TenantReviewDto ToTenantReviewDto(this TenantReview review)
        {
            var period = review.RentalPeriod;
            return new TenantReviewDto
            {
                Id = review.Id,
                RentalPeriodId = review.RentalPeriodId,
                ReviewerId = review.ReviewerId,
                RevieweeId = review.RevieweeId,
                Rating = review.Rating,
                PaymentPunctualityRating = review.PaymentPunctualityRating,
                PropertyCareRating = review.PropertyCareRating,
                CommunicationRating = review.CommunicationRating,
                Comment = review.Comment,
                TenantReply = review.TenantReply,
                RepliedAt = review.RepliedAt,
                Status = review.Status.ToString(),
                ReviewedBy = review.ReviewedBy,
                ModeratorNote = review.ModeratorNote,
                CreatedAt = review.CreatedAt,
                UpdatedAt = review.UpdatedAt,
                Reviewer = review.Reviewer?.ToTenantReviewUserDto(),
                Reviewee = review.Reviewee?.ToTenantReviewUserDto(),
                RentalPeriod = period == null ? null : new TenantReviewRentalPeriodDto
                {
                    Id = period.Id,
                    StartDate = period.StartDate,
                    EndDate = period.EndDate,
                    RoomId = period.RoomId,
                    RoomName = period.Room?.RoomName ?? period.Room?.Title
                }
            };
        }

        public static TenantReviewStatsDto ToTenantReviewStatsDto(this ICollection<TenantReview> reviews)
        {
            static double Avg(IEnumerable<short?> values)
            {
                var list = values.Where(v => v.HasValue).Select(v => (double)v!.Value).ToList();
                return list.Count == 0 ? 0 : Math.Round(list.Average(), 1);
            }

            return new TenantReviewStatsDto
            {
                TotalReviews = reviews.Count,
                AvgRating = Avg(reviews.Select(r => (short?)r.Rating)),
                AvgPaymentPunctuality = Avg(reviews.Select(r => r.PaymentPunctualityRating)),
                AvgPropertyCare = Avg(reviews.Select(r => r.PropertyCareRating)),
                AvgCommunication = Avg(reviews.Select(r => r.CommunicationRating))
            };
        }

        public static CompletedRentalItemDto ToCompletedRentalItemDto(this RoomRentalPeriod period, TenantReview? review)
        {
            return new CompletedRentalItemDto
            {
                Id = review?.Id ?? period.Id,
                RentalPeriodId = period.Id,
                Tenant = period.User.ToTenantReviewUserDto(),
                Room = new CompletedRentalRoomDto
                {
                    Id = period.RoomId,
                    RoomName = period.Room?.RoomName ?? period.Room?.Title ?? "Phòng trọ"
                },
                StartDate = period.StartDate,
                EndDate = period.EndDate ?? DateTime.UtcNow,
                RentalStatus = period.Status.ToString(),
                HasReview = review != null,
                ReviewStatus = review?.Status.ToString(),
                ReviewId = review?.Id
            };
        }

        // ---------- Roommate search ----------

        public static RoommateSearchUserDto ToRoommateSearchUserDto(this User user)
        {
            return new RoommateSearchUserDto
            {
                Id = user.Id,
                FullName = user.FullName,
                AvatarUrl = user.AvatarUrl,
                Gender = user.Gender
            };
        }

        public static RoommateSearchLifestyleDto? ToRoommateSearchLifestyleDto(this LifestyleProfile? lifestyle, List<string> interests)
        {
            if (lifestyle == null) return null;
            return new RoommateSearchLifestyleDto
            {
                Smoking = lifestyle.Smoking,
                Drinking = lifestyle.Drinking,
                PetsAllowed = lifestyle.PetsAllowed,
                SleepSchedule = lifestyle.SleepSchedule,
                WorkFromHome = lifestyle.WorkFromHome,
                PersonalityType = lifestyle.PersonalityType,
                SocialLevel = lifestyle.SocialLevel,
                Cleanliness = lifestyle.Cleanliness,
                NoiseTolerance = lifestyle.NoiseTolerance,
                GuestFrequency = lifestyle.GuestFrequency,
                Interests = interests,
                DealBreakers = lifestyle.DealBreakers
            };
        }

        public static RoommateSearchPreferenceDto? ToRoommateSearchPreferenceDto(this UserPreference? preference, List<UserPreferenceDistrict> districts)
        {
            if (preference == null) return null;
            var districtNames = districts.Select(d => d.District).Where(d => !string.IsNullOrWhiteSpace(d)).Distinct().ToList();
            var first = districts.FirstOrDefault();
            return new RoommateSearchPreferenceDto
            {
                PreferredDistricts = districtNames,
                RoomType = preference.RoomType?.ToString(),
                BudgetMin = preference.BudgetMin,
                BudgetMax = preference.BudgetMax,
                PreferredLocation = first == null ? null : $"{first.District}, {first.City}"
            };
        }
    }
}
