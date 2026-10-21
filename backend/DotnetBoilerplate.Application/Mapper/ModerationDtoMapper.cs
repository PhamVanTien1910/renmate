using System.Text.Json;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Application.Mapper
{
    /// <summary>Entity → DTO mappings used by the moderation service.</summary>
    public static class ModerationDtoMapper
    {
        public static ModerationUserBriefDto ToModerationUserBriefDto(this User user)
        {
            return new ModerationUserBriefDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                AvatarUrl = user.AvatarUrl
            };
        }

        /// <summary>Moderation state shown in the moderator UI for a room post.</summary>
        public static string ToRoomModerationStatus(this RoomStatusEnum status)
        {
            return status switch
            {
                RoomStatusEnum.PENDING => "pending_review",
                RoomStatusEnum.MAINTENANCE => "rejected",
                _ => "approved"
            };
        }

        public static ModeratorRoomItemDto ToModeratorRoomItemDto(this Room room)
        {
            var images = room.Images
                .OrderByDescending(img => img.IsPrimary)
                .Select(img => img.ImageUrl)
                .ToList();

            return new ModeratorRoomItemDto
            {
                RoomPostId = room.Id,
                RentalId = room.RentalId,
                Title = room.Title,
                Description = room.Description,
                Price = room.Price,
                Area = room.SizeM2 ?? 0,
                MaxOccupants = room.MaxOccupants,
                Status = room.Status.ToString(),
                ModerationStatus = room.Status.ToRoomModerationStatus(),
                ThumbnailUrl = images.FirstOrDefault(),
                CreatedAt = room.CreatedAt,
                ModeratedAt = room.ModeratedAt,
                Images = images,
                Amenities = room.Amenities
                    .Where(ra => ra.Amenity != null)
                    .Select(ra => new ModeratorAmenityDto { Id = ra.AmenityId, Name = ra.Amenity.Name })
                    .ToList()
            };
        }

        public static ModeratorRentalItemDto ToModeratorRentalItemDto(this Rental rental)
        {
            return new ModeratorRentalItemDto
            {
                Id = rental.Id,
                Title = rental.Title,
                Description = rental.Description,
                Status = rental.Status.ToString(),
                CreatedAt = rental.CreatedAt,
                ModeratedAt = rental.ModeratedAt,
                Owner = rental.Owner?.ToModerationUserBriefDto(),
                Location = rental.Location == null ? null : new ModeratorRentalLocationDto
                {
                    Id = rental.Location.Id,
                    Address = rental.Location.Address,
                    District = rental.Location.District,
                    City = rental.Location.City
                },
                Images = rental.Images.OrderBy(img => img.DisplayOrder).Select(img => img.ImageUrl).ToList(),
                Documents = rental.Documents.Select(d => new ModeratorRentalDocumentDto
                {
                    Id = d.Id,
                    DocumentType = d.DocumentType.ToString(),
                    ImageUrl = d.ImageUrl,
                    Status = d.Status.ToString(),
                    Note = d.Note
                }).ToList(),
                RoomsCount = rental.Rooms.Count
            };
        }

        public static ModeratorReportDto ToModeratorReportDto(this Report report, User? targetUser)
        {
            return new ModeratorReportDto
            {
                Id = report.Id,
                ReporterId = report.ReporterId,
                TargetType = report.TargetType.ToString(),
                TargetId = report.TargetId,
                Reason = report.Reason,
                Description = report.Description,
                Status = report.Status.ToString(),
                ReviewedBy = report.ReviewedBy,
                ModeratorNote = report.ModeratorNote,
                ReviewedAt = report.ReviewedAt,
                CreatedAt = report.CreatedAt,
                UpdatedAt = report.ReviewedAt ?? report.CreatedAt,
                Reporter = report.Reporter?.ToModerationUserBriefDto(),
                TargetUser = targetUser?.ToModerationUserBriefDto(),
                Moderator = report.Reviewer == null ? null : new ModerationUserBriefDto
                {
                    Id = report.Reviewer.Id,
                    FullName = report.Reviewer.FullName
                }
            };
        }

        private static DateTime? ReviewedAt(this Feedback feedback)
        {
            return feedback.Status == ReviewStatusEnum.PENDING ? null : feedback.UpdatedAt;
        }

        private static string? RoomAddress(this Room? room)
        {
            var location = room?.Rental?.Location;
            return location == null ? null : $"{location.Address}, {location.District}, {location.City}";
        }

        public static ModeratorReviewItemDto ToModeratorReviewItemDto(this Feedback feedback)
        {
            return new ModeratorReviewItemDto
            {
                Id = feedback.Id,
                ReviewId = feedback.Id,
                ReviewerId = feedback.UserId,
                ReviewerName = feedback.User?.FullName,
                ReviewerEmail = feedback.User?.Email,
                ReviewerAvatar = feedback.User?.AvatarUrl,
                TargetType = "ROOM",
                TargetId = feedback.RoomId,
                RoomName = feedback.Room == null ? null : (feedback.Room.Title ?? feedback.Room.RoomName),
                RoomAddress = feedback.Room.RoomAddress(),
                RoomImageUrl = feedback.Room?.Images
                    .OrderByDescending(img => img.IsPrimary)
                    .Select(img => img.ImageUrl)
                    .FirstOrDefault(),
                Rating = feedback.Rating,
                Content = feedback.Comment,
                Status = feedback.Status.ToString(),
                ReviewedBy = feedback.ReviewedBy,
                ReviewedAt = feedback.ReviewedAt(),
                ModeratorNote = feedback.ModeratorNote,
                CreatedAt = feedback.CreatedAt
            };
        }

        public static ModeratorReviewDetailDto ToModeratorReviewDetailDto(this Feedback feedback)
        {
            var period = feedback.RentalPeriod;
            return new ModeratorReviewDetailDto
            {
                Id = feedback.Id,
                Status = feedback.Status.ToString(),
                Rating = feedback.Rating,
                Comment = feedback.Comment,
                CleanlinessRating = feedback.CleanlinessRating,
                LocationRating = feedback.LocationRating,
                ValueRating = feedback.ValueRating,
                LandlordRating = feedback.LandlordRating,
                CreatedAt = feedback.CreatedAt,
                ReviewedBy = feedback.ReviewedBy,
                ReviewedAt = feedback.ReviewedAt(),
                ModeratorNote = feedback.ModeratorNote,
                ModeratorName = feedback.Reviewer?.FullName,
                Tenant = feedback.User == null ? null : new ModerationUserBriefDto
                {
                    Id = feedback.User.Id,
                    FullName = feedback.User.FullName,
                    Email = feedback.User.Email,
                    AvatarUrl = feedback.User.AvatarUrl
                },
                Room = feedback.Room == null ? null : new ModeratorReviewRoomDto
                {
                    Id = feedback.Room.Id,
                    RoomName = feedback.Room.Title ?? feedback.Room.RoomName,
                    Address = feedback.Room.RoomAddress() ?? string.Empty,
                    Images = feedback.Room.Images
                        .OrderByDescending(img => img.IsPrimary)
                        .Select(img => img.ImageUrl)
                        .ToList()
                },
                Contract = period == null ? null : new ModeratorReviewContractDto
                {
                    StartDate = period.StartDate,
                    EndDate = period.EndDate,
                    ActualPrice = period.ActualPrice,
                    DaysRented = (int)Math.Max(0, ((period.EndDate ?? DateTime.UtcNow) - period.StartDate).TotalDays)
                }
            };
        }

        public static ModerationQueueItemDto ToModerationQueueItemDto(this ModerationQueue item)
        {
            return new ModerationQueueItemDto
            {
                Id = item.Id,
                TargetType = item.TargetType,
                TargetId = item.TargetId,
                Category = item.Category,
                Priority = item.Priority,
                Status = item.Status.ToString(),
                CreatedAt = item.CreatedAt,
                ResolvedAt = item.ResolvedAt,
                DueBy = item.DueBy,
                AssignedTo = item.AssignedTo,
                AssignedAt = item.AssignedAt,
                Users = item.Assignee == null ? null : new ModerationUserBriefDto
                {
                    Id = item.Assignee.Id,
                    FullName = item.Assignee.FullName,
                    Email = item.Assignee.Email
                }
            };
        }

        public static ModeratorLogDto ToModeratorLogDto(this ModeratorLog log)
        {
            return new ModeratorLogDto
            {
                Id = log.Id,
                ModeratorId = log.ModeratorId,
                TargetType = log.TargetType,
                TargetId = log.TargetId,
                Action = log.Action,
                PreviousStatus = log.PreviousStatus,
                NewStatus = log.NewStatus,
                Note = log.Reason,
                Metadata = ParseMetadata(log.Metadata),
                CreatedAt = log.CreatedAt,
                Users = log.Moderator == null ? null : new ModerationUserBriefDto
                {
                    Id = log.Moderator.Id,
                    FullName = log.Moderator.FullName,
                    Email = log.Moderator.Email
                }
            };
        }

        private static JsonElement? ParseMetadata(string? metadata)
        {
            if (string.IsNullOrWhiteSpace(metadata)) return null;
            try
            {
                return JsonSerializer.Deserialize<JsonElement>(metadata);
            }
            catch (JsonException)
            {
                return null;
            }
        }

        public static ModeratorUserItemDto ToModeratorUserItemDto(this User user, int warningCount)
        {
            return new ModeratorUserItemDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                AvatarUrl = user.AvatarUrl,
                Role = user.Role.ToString(),
                Status = user.Status.ToString(),
                WarningCount = warningCount,
                CreatedAt = user.CreatedAt
            };
        }
    }
}
