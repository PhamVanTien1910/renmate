using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Mapper
{
    /// <summary>Entity → DTO mappings for the admin core endpoints (users, verifications, rental status).</summary>
    public static class AdminCoreDtoMapper
    {
        private const int RecentPreorderLimit = 10;

        public static AdminUserItemDto ToAdminUserItemDto(this User u)
        {
            return new AdminUserItemDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email,
                Phone = u.Phone,
                AvatarUrl = u.AvatarUrl,
                Role = u.Role.ToString(),
                Status = u.Status.ToString(),
                IsVip = u.IsVip,
                CreatedAt = u.CreatedAt
            };
        }

        public static AdminUserDetailDto ToAdminUserDetailDto(this User u, int totalFavorites)
        {
            var preference = u.Preference;
            return new AdminUserDetailDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email,
                Phone = u.Phone,
                AvatarUrl = u.AvatarUrl,
                Role = u.Role.ToString(),
                Status = u.Status.ToString(),
                IsVip = u.IsVip,
                CreatedAt = u.CreatedAt,
                UpdatedAt = u.UpdatedAt,
                Wallet = u.Wallet == null ? null : new AdminUserWalletDto
                {
                    Id = u.Wallet.Id,
                    Balance = u.Wallet.Balance,
                    CreatedAt = u.Wallet.CreatedAt
                },
                Rentals = u.OwnedRentals
                    .OrderByDescending(r => r.CreatedAt)
                    .Select(r => new AdminUserRentalDto
                    {
                        Id = r.Id,
                        Title = r.Title,
                        Status = r.Status.ToString(),
                        CreatedAt = r.CreatedAt,
                        Rooms = r.Rooms.Select(rm => new AdminIdDto { Id = rm.Id }).ToList()
                    })
                    .ToList(),
                LifestyleProfile = u.LifestyleProfile == null ? null : new AdminUserLifestyleDto
                {
                    Id = u.LifestyleProfile.Id,
                    OccupationType = u.LifestyleProfile.OccupationType,
                    PersonalityType = u.LifestyleProfile.PersonalityType,
                    CreatedAt = u.LifestyleProfile.CreatedAt
                },
                Preference = preference == null ? null : new AdminUserPreferenceDto
                {
                    Id = preference.Id,
                    BudgetMin = preference.BudgetMin,
                    BudgetMax = preference.BudgetMax,
                    RoomType = preference.RoomType?.ToString(),
                    PreferredLocation = preference.PreferredDistricts.Count == 0
                        ? null
                        : string.Join("; ", preference.PreferredDistricts.Select(d => $"{d.District}, {d.City}"))
                },
                Preorders = u.Preorders
                    .OrderByDescending(p => p.CreatedAt)
                    .Take(RecentPreorderLimit)
                    .Select(p => new AdminUserPreorderDto
                    {
                        Id = p.Id,
                        Status = p.Status.ToString(),
                        PaymentStatus = p.PaymentStatus.ToString(),
                        DepositAmount = p.DepositAmount,
                        CreatedAt = p.CreatedAt
                    })
                    .ToList(),
                Stats = new AdminUserStatsDto
                {
                    TotalRentals = u.OwnedRentals.Count,
                    TotalFavorites = totalFavorites,
                    TotalPreorders = u.Preorders.Count
                }
            };
        }

        public static CitizenCardVerificationItemDto ToCitizenCardVerificationItemDto(this CitizenCardVerification c)
        {
            return new CitizenCardVerificationItemDto
            {
                Id = c.Id,
                UserId = c.UserId,
                CitizenCardNumber = c.CitizenCardNumber,
                CitizenCardFrontImageUrl = c.FrontImageUrl,
                CitizenCardBackImageUrl = c.BackImageUrl,
                Status = c.Status.ToString(),
                ReviewNote = c.ReviewNote,
                SubmittedAt = c.SubmittedAt,
                ReviewedAt = c.ReviewedAt,
                ReviewedBy = c.ReviewedBy,
                User = c.User == null ? null : new CitizenCardUserDto
                {
                    Id = c.User.Id,
                    FullName = c.User.FullName,
                    Email = c.User.Email,
                    Phone = c.User.Phone,
                    Role = c.User.Role.ToString()
                }
            };
        }
    }
}
