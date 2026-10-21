using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json.Serialization;
using System.Threading.Tasks;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("moderator")]
    [Route("api/moderator")]
    public class ModeratorController : ControllerBase
    {
        private readonly DataContext _context;

        public ModeratorController(DataContext context)
        {
            _context = context;
        }

        // ==========================================
        // 1. DUYỆT BÀI ĐĂNG PHÒNG (ROOM POSTS)
        // ==========================================

        [HttpGet("rooms")]
        public async Task<IActionResult> GetRoomsForModeration([FromQuery] string? status = null)
        {
            var query = _context.Rooms
                .AsNoTracking()
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(status) && status.ToLower() != "all")
            {
                if (Enum.TryParse<RoomStatusEnum>(status, true, out var st))
                {
                    query = query.Where(r => r.Status == st);
                }
            }

            var rooms = await query.OrderByDescending(r => r.CreatedAt).ToListAsync();

            var data = rooms.Select(r => new
            {
                room_post_id = r.Id,
                rental_id = r.RentalId,
                title = r.Title,
                description = r.Description,
                price = r.Price,
                area = r.SizeM2 ?? 0,
                max_occupants = r.MaxOccupants,
                status = r.Status.ToString(),
                moderation_status = r.Status == RoomStatusEnum.PENDING ? "pending_review" :
                                    (r.Status == RoomStatusEnum.MAINTENANCE ? "rejected" : "approved"),
                created_at = r.CreatedAt,
                images = r.Images.OrderByDescending(img => img.IsPrimary).Select(img => img.ImageUrl).ToList(),
                amenities = r.Amenities.Select(ra => new
                {
                    id = ra.AmenityId,
                    name = ra.Amenity.Name
                }).ToList()
            }).ToList();

            return Ok(new
            {
                success = true,
                data = data
            });
        }

        [HttpPut("rooms/{roomPostId:guid}/moderate")]
        public async Task<IActionResult> ModerateRoomPost(Guid roomPostId, [FromBody] ModerateRoomPostRequest request)
        {
            var room = await _context.Rooms.FirstOrDefaultAsync(r => r.Id == roomPostId);
            if (room == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy phòng trọ" });
            }

            var decision = request.Decision?.ToLowerInvariant() ?? "approved";
            if (decision == "approved")
            {
                room.Status = RoomStatusEnum.AVAILABLE;
            }
            else
            {
                room.Status = RoomStatusEnum.MAINTENANCE;
            }

            room.ModeratedAt = DateTime.UtcNow;
            room.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = decision == "approved" ? "Duyệt bài đăng phòng thành công" : "Từ chối bài đăng phòng thành công",
                data = new
                {
                    room_post_id = room.Id,
                    status = room.Status.ToString(),
                    decision = decision,
                    moderated_at = room.ModeratedAt
                }
            });
        }

        // ==========================================
        // 2. DUYỆT KHU TRỌ (RENTALS)
        // ==========================================

        [HttpGet("rentals/moderation")]
        public async Task<IActionResult> GetRentalsForModeration()
        {
            var rentals = await _context.Rentals
                .AsNoTracking()
                .Include(r => r.Owner)
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Documents)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            var data = rentals.Select(r => new
            {
                id = r.Id,
                title = r.Title,
                description = r.Description,
                status = r.Status.ToString(),
                createdAt = r.CreatedAt,
                owner = r.Owner != null ? new
                {
                    id = r.Owner.Id,
                    fullName = r.Owner.FullName,
                    avatarUrl = r.Owner.AvatarUrl,
                    email = r.Owner.Email,
                    phone = r.Owner.Phone
                } : null,
                location = r.Location != null ? new
                {
                    id = r.Location.Id,
                    address = r.Location.Address,
                    district = r.Location.District,
                    city = r.Location.City
                } : null,
                images = r.Images.OrderBy(img => img.DisplayOrder).Select(img => img.ImageUrl).ToList(),
                documents = r.Documents.Select(d => new
                {
                    id = d.Id,
                    documentType = d.DocumentType.ToString(),
                    imageUrl = d.ImageUrl,
                    status = d.Status.ToString(),
                    note = d.Note
                }).ToList()
            }).ToList();

            return Ok(new
            {
                success = true,
                data = data
            });
        }

        [HttpPatch("rentals/{rentalId:guid}/status")]
        [HttpPut("rentals/{rentalId:guid}/status")]
        public async Task<IActionResult> ModerateRentalStatus(Guid rentalId, [FromBody] ModerateRentalStatusRequest request)
        {
            var rental = await _context.Rentals.FirstOrDefaultAsync(r => r.Id == rentalId);
            if (rental == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy khu trọ" });
            }

            if (!string.IsNullOrWhiteSpace(request.Status) && Enum.TryParse<RentalStatusEnum>(request.Status, true, out var st))
            {
                rental.Status = st;
            }
            else if (request.Decision?.ToLowerInvariant() == "approved")
            {
                rental.Status = RentalStatusEnum.AVAILABLE;
            }
            else if (request.Decision?.ToLowerInvariant() == "rejected")
            {
                rental.Status = RentalStatusEnum.VIOLATE;
            }

            rental.ModeratedAt = DateTime.UtcNow;
            rental.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Cập nhật trạng thái duyệt khu trọ thành công",
                data = new
                {
                    rental_id = rental.Id,
                    status = rental.Status.ToString()
                }
            });
        }

        // ==========================================
        // 3. OVERVIEW & QUEUE
        // ==========================================

        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview()
        {
            var pendingRooms = await _context.Rooms.CountAsync(r => r.Status == RoomStatusEnum.PENDING);
            var pendingRentals = await _context.Rentals.CountAsync(r => r.Status == RentalStatusEnum.PENDING);
            var pendingReviews = await _context.Feedbacks.CountAsync(f => f.Status == ReviewStatusEnum.PENDING);
            var pendingReports = await _context.Reports.CountAsync(r => r.Status == ReportStatusEnum.PENDING);

            return Ok(new
            {
                success = true,
                data = new
                {
                    pending_rooms = pendingRooms,
                    pending_rentals = pendingRentals,
                    pending_reviews = pendingReviews,
                    pending_reports = pendingReports,
                    total_pending = pendingRooms + pendingRentals + pendingReviews + pendingReports
                }
            });
        }

        [HttpGet("queue/check")]
        public IActionResult CheckQueue([FromQuery] string? targetType, [FromQuery] string? targetId)
        {
            return Ok(new
            {
                success = true,
                data = new
                {
                    hasQueue = false
                }
            });
        }

        [HttpGet("/admin/stats")]
        [HttpGet("/api/admin/stats")]
        public async Task<IActionResult> GetAdminStats()
        {
            var totalUsers = await _context.Users.CountAsync();
            var admins = await _context.Users.CountAsync(u => u.Role == UserRoleEnum.ADMIN);
            var landlords = await _context.Users.CountAsync(u => u.Role == UserRoleEnum.LANDLORD);
            var tenants = await _context.Users.CountAsync(u => u.Role == UserRoleEnum.TENANT);
            var moderators = await _context.Users.CountAsync(u => u.Role == UserRoleEnum.MODERATOR);

            var active = await _context.Users.CountAsync(u => u.Status == UserStatusEnum.ACTIVE);
            var banned = await _context.Users.CountAsync(u => u.Status == UserStatusEnum.BANNED);

            return Ok(new
            {
                success = true,
                data = new
                {
                    users = new
                    {
                        total = totalUsers,
                        byRole = new
                        {
                            admins,
                            landlords,
                            tenants,
                            moderators
                        },
                        byStatus = new
                        {
                            active,
                            banned
                        }
                    }
                }
            });
        }

        [HttpGet("/rentals/stats")]
        [HttpGet("/api/rentals/stats")]
        public async Task<IActionResult> GetRentalStats()
        {
            var total = await _context.Rentals.CountAsync();
            var available = await _context.Rentals.CountAsync(r => r.Status == RentalStatusEnum.AVAILABLE);
            var unavailable = await _context.Rentals.CountAsync(r => r.Status == RentalStatusEnum.UNAVAILABLE);
            var hidden = await _context.Rentals.CountAsync(r => r.Status == RentalStatusEnum.HIDDEN);
            var violate = await _context.Rentals.CountAsync(r => r.Status == RentalStatusEnum.VIOLATE);
            var pending = await _context.Rentals.CountAsync(r => r.Status == RentalStatusEnum.PENDING);
            var suspend = await _context.Rentals.CountAsync(r => r.Status == RentalStatusEnum.SUSPEND);

            var now = DateTime.UtcNow;
            var startOfMonth = new DateTime(now.Year, now.Month, 1);
            var thisMonth = await _context.Rentals.CountAsync(r => r.CreatedAt >= startOfMonth);

            return Ok(new
            {
                success = true,
                data = new
                {
                    total,
                    byStatus = new
                    {
                        available,
                        unavailable,
                        hidden,
                        violate,
                        pending,
                        suspend
                    },
                    thisMonth
                }
            });
        }

        [HttpGet("/vip/packages")]
        [HttpGet("/api/vip/packages")]
        [HttpGet("/admin/vip/packages")]
        [HttpGet("/api/admin/vip/packages")]
        public async Task<IActionResult> GetVipPackages([FromQuery] string? targetRole = null)
        {
            var query = _context.VipPackages.AsNoTracking().Where(p => p.IsActive);
            if (!string.IsNullOrWhiteSpace(targetRole) && Enum.TryParse<UserRoleEnum>(targetRole, true, out var role))
            {
                query = query.Where(p => p.TargetRole == role);
            }

            var packages = await query
                .OrderBy(p => p.Price)
                .Select(p => new
                {
                    id = p.Id,
                    name = p.Name,
                    description = p.Description,
                    durationDays = p.DurationDays,
                    price = p.Price,
                    targetRole = p.TargetRole.ToString(),
                    isActive = p.IsActive,
                    createdAt = p.CreatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                data = packages
            });
        }
    }

    public class ModerateRoomPostRequest
    {
        public string Decision { get; set; } = "approved"; // "approved" or "rejected"
        public string? Note { get; set; }
    }

    public class ModerateRentalStatusRequest
    {
        public string? Status { get; set; }
        public string? Decision { get; set; }
        public string? Note { get; set; }
    }
}
