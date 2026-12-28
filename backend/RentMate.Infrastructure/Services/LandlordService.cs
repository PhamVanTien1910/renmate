using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using RentMate.Application.Dtos;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Services.Landlord;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Services
{
    public class LandlordService : ILandlordService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public LandlordService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        private Guid GetEffectiveLandlordId()
        {
            return _currentUserService.CurrentUserId ?? DatabaseSeeder.DemoLandlordId;
        }

        // ==================== 1. RENTALS MANAGEMENT ====================

        public async Task<ApiResponse<LandlordRentalDetailDto>> CreateRentalAsync(
            CreateRentalDto dto,
            List<string>? fileUrls = null,
            List<string>? documentTypes = null)
        {
            var landlordId = GetEffectiveLandlordId();

            // Verify landlord user exists
            var landlord = await _context.Users.FirstOrDefaultAsync(u => u.Id == landlordId);
            if (landlord == null)
            {
                landlordId = DatabaseSeeder.DemoLandlordId;
                landlord = await _context.Users.FirstOrDefaultAsync(u => u.Id == landlordId);
            }

            // Create Location
            var location = new Location
            {
                Id = Guid.NewGuid(),
                Address = string.IsNullOrWhiteSpace(dto.Address) ? "Đang cập nhật" : dto.Address.Trim(),
                District = string.IsNullOrWhiteSpace(dto.District) ? "Hải Châu" : dto.District.Trim(),
                City = string.IsNullOrWhiteSpace(dto.City) ? "Đà Nẵng" : dto.City.Trim(),
                Latitude = 16.0544,
                Longitude = 108.2022
            };
            _context.Locations.Add(location);

            // Parse PropertyType
            var propType = PropertyTypeEnum.boarding_house;
            if (!string.IsNullOrWhiteSpace(dto.PropertyType) &&
                Enum.TryParse<PropertyTypeEnum>(dto.PropertyType.Trim().ToLowerInvariant(), true, out var parsedProp))
            {
                propType = parsedProp;
            }

            // Create Rental
            var rental = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = landlordId,
                LocationId = location.Id,
                Title = string.IsNullOrWhiteSpace(dto.Title) ? "Phòng trọ mới" : dto.Title.Trim(),
                Summary = dto.Summary ?? (dto.Title.Length > 100 ? dto.Title.Substring(0, 100) : dto.Title),
                Description = dto.Description,
                PropertyType = propType,
                AvailableRooms = dto.AvailableRooms ?? 1,
                Status = RentalStatusEnum.PENDING,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            _context.Rentals.Add(rental);

            // Add Images
            if (dto.Images != null && dto.Images.Count > 0)
            {
                short order = 0;
                foreach (var imgUrl in dto.Images.Where(u => !string.IsNullOrWhiteSpace(u)))
                {
                    _context.RentalImages.Add(new RentalImage
                    {
                        Id = Guid.NewGuid(),
                        RentalId = rental.Id,
                        ImageUrl = imgUrl.Trim(),
                        DisplayOrder = order++
                    });
                }
            }
            else
            {
                // Default placeholder image
                _context.RentalImages.Add(new RentalImage
                {
                    Id = Guid.NewGuid(),
                    RentalId = rental.Id,
                    ImageUrl = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
                    DisplayOrder = 0
                });
            }

            // Add Documents
            if (fileUrls != null && fileUrls.Count > 0)
            {
                for (int i = 0; i < fileUrls.Count; i++)
                {
                    var fileUrl = fileUrls[i];
                    var typeStr = (documentTypes != null && i < documentTypes.Count) ? documentTypes[i] : "OTHER";

                    var docType = DocumentTypeEnum.OTHER;
                    if (Enum.TryParse<DocumentTypeEnum>(typeStr, true, out var parsedDocType))
                    {
                        docType = parsedDocType;
                    }

                    _context.RentalDocuments.Add(new RentalDocument
                    {
                        Id = Guid.NewGuid(),
                        RentalId = rental.Id,
                        DocumentType = docType,
                        ImageUrl = fileUrl,
                        Status = CitizenCardStatusEnum.PENDING,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    });
                }
            }

            await _context.SaveChangesAsync();

            var detail = await GetRentalDetailAsync(rental.Id);
            return new ApiResponse<LandlordRentalDetailDto>
            {
                Success = true,
                Data = detail.Data,
                Message = "Tạo phòng trọ thành công"
            };
        }

        public async Task<ApiResponse<List<LandlordRentalItemDto>>> GetMyRentalsAsync(int page = 1, int limit = 10, string? status = null)
        {
            var landlordId = GetEffectiveLandlordId();

            var query = _context.Rentals
                .AsNoTracking()
                .Include(r => r.Owner)
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                .Where(r => r.OwnerId == landlordId);

            if (!string.IsNullOrWhiteSpace(status) && status.ToLower() != "all")
            {
                if (Enum.TryParse<RentalStatusEnum>(status, true, out var st))
                {
                    query = query.Where(r => r.Status == st);
                }
            }

            var total = await query.CountAsync();
            page = Math.Max(1, page);
            limit = Math.Max(1, limit);
            var totalPages = (int)Math.Ceiling((double)total / limit);

            var rentals = await query
                .OrderByDescending(r => r.CreatedAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = rentals.Select(r => new LandlordRentalItemDto
            {
                Id = r.Id,
                Title = r.Title,
                Description = r.Description,
                Status = r.Status.ToString(),
                CreatedAt = r.CreatedAt,
                Owner = r.Owner != null ? new LandlordRentalOwnerDto
                {
                    Id = r.Owner.Id,
                    FullName = r.Owner.FullName,
                    AvatarUrl = r.Owner.AvatarUrl,
                    Email = r.Owner.Email,
                    Phone = r.Owner.Phone
                } : null,
                Location = r.Location != null ? new LandlordRentalLocationDto
                {
                    Id = r.Location.Id,
                    Address = r.Location.Address,
                    District = r.Location.District,
                    City = r.Location.City
                } : null,
                Images = r.Images.OrderBy(img => img.DisplayOrder).Select(img => img.ImageUrl).ToList(),
                ImageCount = r.Images.Count,
                AvailableRooms = r.Rooms.Count(rm => rm.Status == RoomStatusEnum.AVAILABLE),
                TotalRooms = r.Rooms.Count,
                RentedRooms = r.Rooms.Count(rm => rm.Status != RoomStatusEnum.AVAILABLE),
                MinPrice = r.Rooms.Any() ? r.Rooms.Min(rm => rm.Price) : 0,
                MaxPrice = r.Rooms.Any() ? r.Rooms.Max(rm => rm.Price) : 0,
                PropertyType = r.PropertyType.ToString(),
                UpdatedAt = r.UpdatedAt
            }).ToList();

            return new ApiResponse<List<LandlordRentalItemDto>>
            {
                Success = true,
                Data = dtos,
                Pagination = new PaginationMeta
                {
                    Page = page,
                    Limit = limit,
                    Total = total,
                    Pages = totalPages
                }
            };
        }

        public async Task<ApiResponse<LandlordRentalDetailDto>> GetRentalDetailAsync(Guid rentalId)
        {
            var rental = await _context.Rentals
                .AsNoTracking()
                .Include(r => r.Owner)
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Amenities)
                        .ThenInclude(ra => ra.Amenity)
                .FirstOrDefaultAsync(r => r.Id == rentalId);

            if (rental == null)
            {
                return new ApiResponse<LandlordRentalDetailDto>
                {
                    Success = false,
                    Message = "Không tìm thấy bất động sản"
                };
            }

            var dto = new LandlordRentalDetailDto
            {
                Id = rental.Id,
                Title = rental.Title,
                Description = rental.Description,
                Status = rental.Status.ToString(),
                CreatedAt = rental.CreatedAt,
                Owner = rental.Owner != null ? new LandlordRentalOwnerDto
                {
                    Id = rental.Owner.Id,
                    FullName = rental.Owner.FullName,
                    AvatarUrl = rental.Owner.AvatarUrl,
                    Email = rental.Owner.Email,
                    Phone = rental.Owner.Phone
                } : null,
                Location = rental.Location != null ? new LandlordRentalLocationDto
                {
                    Id = rental.Location.Id,
                    Address = rental.Location.Address,
                    District = rental.Location.District,
                    City = rental.Location.City
                } : null,
                Images = rental.Images.OrderBy(img => img.DisplayOrder).Select(img => img.ImageUrl).ToList(),
                Rooms = rental.Rooms.Select(rm => (object)new
                {
                    id = rm.Id,
                    title = rm.Title,
                    roomName = rm.RoomName,
                    price = rm.Price,
                    sizeM2 = rm.SizeM2,
                    status = rm.Status.ToString(),
                    images = rm.Images.Select(i => i.ImageUrl).ToList(),
                    amenities = rm.Amenities.Select(ra => ra.Amenity.Name).ToList()
                }).ToList()
            };

            return new ApiResponse<LandlordRentalDetailDto>
            {
                Success = true,
                Data = dto
            };
        }

        public async Task<ApiResponse<LandlordRentalDetailDto>> UpdateRentalAsync(Guid rentalId, UpdateRentalDto dto)
        {
            var rental = await _context.Rentals
                .Include(r => r.Location)
                .Include(r => r.Images)
                .FirstOrDefaultAsync(r => r.Id == rentalId);

            if (rental == null)
            {
                return new ApiResponse<LandlordRentalDetailDto>
                {
                    Success = false,
                    Message = "Không tìm thấy bất động sản"
                };
            }

            if (!string.IsNullOrWhiteSpace(dto.Title)) rental.Title = dto.Title.Trim();
            if (dto.Summary != null) rental.Summary = dto.Summary;
            if (dto.Description != null) rental.Description = dto.Description;
            if (dto.AvailableRooms.HasValue) rental.AvailableRooms = dto.AvailableRooms.Value;

            if (!string.IsNullOrWhiteSpace(dto.PropertyType) &&
                Enum.TryParse<PropertyTypeEnum>(dto.PropertyType, true, out var propType))
            {
                rental.PropertyType = propType;
            }

            if (!string.IsNullOrWhiteSpace(dto.Status) &&
                Enum.TryParse<RentalStatusEnum>(dto.Status, true, out var status))
            {
                rental.Status = status;
            }

            if (rental.Location != null)
            {
                if (!string.IsNullOrWhiteSpace(dto.Address)) rental.Location.Address = dto.Address.Trim();
                if (!string.IsNullOrWhiteSpace(dto.District)) rental.Location.District = dto.District.Trim();
                if (!string.IsNullOrWhiteSpace(dto.City)) rental.Location.City = dto.City.Trim();
            }

            if (dto.Images != null && dto.Images.Count > 0)
            {
                _context.RentalImages.RemoveRange(rental.Images);
                short order = 0;
                foreach (var imgUrl in dto.Images)
                {
                    _context.RentalImages.Add(new RentalImage
                    {
                        Id = Guid.NewGuid(),
                        RentalId = rental.Id,
                        ImageUrl = imgUrl,
                        DisplayOrder = order++
                    });
                }
            }

            rental.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return await GetRentalDetailAsync(rentalId);
        }

        public async Task<ApiResponse<bool>> DeleteRentalAsync(Guid rentalId)
        {
            var rental = await _context.Rentals.FirstOrDefaultAsync(r => r.Id == rentalId);
            if (rental == null)
            {
                return new ApiResponse<bool> { Success = false, Message = "Không tìm thấy bất động sản" };
            }

            _context.Rentals.Remove(rental);
            await _context.SaveChangesAsync();

            return new ApiResponse<bool> { Success = true, Data = true, Message = "Xóa bài đăng thành công" };
        }

        public async Task<ApiResponse<LandlordRentalDocumentsContainerDto>> GetLandlordRentalDocumentsAsync(Guid rentalId)
        {
            var docs = await _context.RentalDocuments
                .AsNoTracking()
                .Where(d => d.RentalId == rentalId)
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync();

            var container = new LandlordRentalDocumentsContainerDto
            {
                Id = rentalId,
                Documents = docs.Select(d => new LandlordRentalDocumentItemDto
                {
                    Id = d.Id,
                    DocumentType = d.DocumentType.ToString(),
                    Status = d.Status.ToString(),
                    SignedUrl = d.ImageUrl,
                    ImageUrl = d.ImageUrl,
                    UploadedAt = d.CreatedAt
                }).ToList()
            };

            return new ApiResponse<LandlordRentalDocumentsContainerDto>
            {
                Success = true,
                Data = container
            };
        }

        // ==================== 2. ROOM POSTS MANAGEMENT ====================

        public async Task<ApiResponse<LandlordRoomPostItemDto>> CreateRoomPostAsync(CreateRoomPostDto dto)
        {
            Guid rentalId = Guid.Empty;
            if (dto.RentalId.HasValue && dto.RentalId.Value != Guid.Empty)
            {
                rentalId = dto.RentalId.Value;
            }
            else if (!string.IsNullOrWhiteSpace(dto.RentalIdString) && Guid.TryParse(dto.RentalIdString, out var parsedRId))
            {
                rentalId = parsedRId;
            }

            var rental = await _context.Rentals.FirstOrDefaultAsync(r => r.Id == rentalId);
            if (rental == null)
            {
                var landlordId = GetEffectiveLandlordId();
                rental = await _context.Rentals.FirstOrDefaultAsync(r => r.OwnerId == landlordId);
                if (rental == null)
                {
                    rental = await _context.Rentals.FirstOrDefaultAsync();
                }

                if (rental == null)
                {
                    return new ApiResponse<LandlordRoomPostItemDto>
                    {
                        Success = false,
                        Message = "Vui lòng tạo phòng trọ (Rental) trước khi đăng tin phòng."
                    };
                }
                rentalId = rental.Id;
            }

            var notApprovedMessage = rental.Status switch
            {
                RentalStatusEnum.PENDING => "Khu trọ đang chờ admin duyệt, chưa thể tạo phòng.",
                RentalStatusEnum.VIOLATE => "Khu trọ đã bị từ chối duyệt, không thể tạo phòng.",
                RentalStatusEnum.SUSPEND => "Khu trọ đang bị tạm khóa, không thể tạo phòng.",
                _ => null
            };
            if (notApprovedMessage != null)
            {
                return new ApiResponse<LandlordRoomPostItemDto>
                {
                    Success = false,
                    Message = notApprovedMessage
                };
            }

            var status = RoomStatusEnum.AVAILABLE;
            if (!string.IsNullOrWhiteSpace(dto.Status) &&
                Enum.TryParse<RoomStatusEnum>(dto.Status, true, out var parsedStatus))
            {
                status = parsedStatus;
            }

            var roomName = !string.IsNullOrWhiteSpace(dto.RoomName) 
                ? dto.RoomName.Trim() 
                : (!string.IsNullOrWhiteSpace(dto.Title) ? dto.Title.Trim() : "Phòng mới");

            var room = new Room
            {
                Id = Guid.NewGuid(),
                RentalId = rentalId,
                RoomName = roomName,
                Title = string.IsNullOrWhiteSpace(dto.Title) ? roomName : dto.Title.Trim(),
                Description = dto.Description,
                RoomType = RoomTypeEnum.PRIVATE,
                Price = dto.Price > 0 ? dto.Price : 3000000,
                SizeM2 = dto.Area ?? dto.SizeM2 ?? 20,
                MaxOccupants = dto.MaxOccupants ?? dto.MaxOccupantsSnake ?? 1,
                Status = status,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            _context.Rooms.Add(room);

            // Images
            var imagesList = dto.Images ?? new List<string>();
            if (!string.IsNullOrWhiteSpace(dto.ThumbnailUrl) && !imagesList.Contains(dto.ThumbnailUrl))
            {
                imagesList.Insert(0, dto.ThumbnailUrl);
            }

            if (imagesList.Count > 0)
            {
                for (int i = 0; i < imagesList.Count; i++)
                {
                    _context.RoomImages.Add(new RoomImage
                    {
                        Id = Guid.NewGuid(),
                        RoomId = room.Id,
                        ImageUrl = imagesList[i],
                        IsPrimary = (i == 0)
                    });
                }
            }
            else
            {
                _context.RoomImages.Add(new RoomImage
                {
                    Id = Guid.NewGuid(),
                    RoomId = room.Id,
                    ImageUrl = "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
                    IsPrimary = true
                });
            }

            // Amenities
            if (dto.AmenityIds != null && dto.AmenityIds.Count > 0)
            {
                foreach (var aid in dto.AmenityIds)
                {
                    if (Guid.TryParse(aid, out var amenityGuid))
                    {
                        var exists = await _context.Amenities.AnyAsync(a => a.Id == amenityGuid);
                        if (exists)
                        {
                            _context.RoomAmenities.Add(new RoomAmenity
                            {
                                RoomId = room.Id,
                                AmenityId = amenityGuid
                            });
                        }
                    }
                }
            }

            await _context.SaveChangesAsync();
            await SyncRentalAvailableRoomsAsync(rental.Id);

            return await GetRoomPostDetailAsync(room.Id);
        }

        public async Task<ApiResponse<List<LandlordRoomPostItemDto>>> GetRoomsByRentalAsync(Guid rentalId, bool includeAllStatuses = true)
        {
            var query = _context.Rooms
                .AsNoTracking()
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .Where(r => r.RentalId == rentalId);

            if (!includeAllStatuses)
            {
                query = query.Where(r => r.Status == RoomStatusEnum.AVAILABLE);
            }

            var rooms = await query.OrderByDescending(r => r.CreatedAt).ToListAsync();

            var dtos = rooms.Select(r => new LandlordRoomPostItemDto
            {
                RoomPostId = r.Id,
                RentalId = r.RentalId,
                Title = r.Title,
                Description = r.Description,
                Price = r.Price,
                Area = r.SizeM2 ?? 0,
                MaxOccupants = r.MaxOccupants,
                Status = r.Status.ToString(),
                ThumbnailUrl = r.Images.FirstOrDefault(i => i.IsPrimary)?.ImageUrl ?? r.Images.FirstOrDefault()?.ImageUrl,
                Images = r.Images.Select(i => i.ImageUrl).ToList(),
                Amenities = r.Amenities.Select(ra => new RoomAmenityBriefDto
                {
                    Id = ra.AmenityId,
                    Name = ra.Amenity.Name,
                    Icon = ra.Amenity.Icon
                }).ToList(),
                CreatedAt = r.CreatedAt
            }).ToList();

            return new ApiResponse<List<LandlordRoomPostItemDto>>
            {
                Success = true,
                Data = dtos
            };
        }

        public async Task<ApiResponse<LandlordRoomPostItemDto>> GetRoomPostDetailAsync(Guid roomId)
        {
            var r = await _context.Rooms
                .AsNoTracking()
                .Include(x => x.Images)
                .Include(x => x.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .FirstOrDefaultAsync(x => x.Id == roomId);

            if (r == null)
            {
                return new ApiResponse<LandlordRoomPostItemDto>
                {
                    Success = false,
                    Message = "Không tìm thấy phòng"
                };
            }

            var dto = new LandlordRoomPostItemDto
            {
                RoomPostId = r.Id,
                RentalId = r.RentalId,
                Title = r.Title,
                Description = r.Description,
                Price = r.Price,
                Area = r.SizeM2 ?? 0,
                MaxOccupants = r.MaxOccupants,
                Status = r.Status.ToString(),
                ThumbnailUrl = r.Images.FirstOrDefault(i => i.IsPrimary)?.ImageUrl ?? r.Images.FirstOrDefault()?.ImageUrl,
                Images = r.Images.Select(i => i.ImageUrl).ToList(),
                Amenities = r.Amenities.Select(ra => new RoomAmenityBriefDto
                {
                    Id = ra.AmenityId,
                    Name = ra.Amenity.Name,
                    Icon = ra.Amenity.Icon
                }).ToList(),
                CreatedAt = r.CreatedAt
            };

            return new ApiResponse<LandlordRoomPostItemDto>
            {
                Success = true,
                Data = dto
            };
        }

        public async Task<ApiResponse<LandlordRoomPostItemDto>> UpdateRoomPostAsync(Guid roomId, UpdateRoomPostDto dto)
        {
            var room = await _context.Rooms
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                .FirstOrDefaultAsync(r => r.Id == roomId);

            if (room == null)
            {
                return new ApiResponse<LandlordRoomPostItemDto>
                {
                    Success = false,
                    Message = "Không tìm thấy phòng"
                };
            }

            if (!string.IsNullOrWhiteSpace(dto.Title)) room.Title = dto.Title.Trim();
            if (!string.IsNullOrWhiteSpace(dto.RoomName)) room.RoomName = dto.RoomName.Trim();
            if (dto.Description != null) room.Description = dto.Description;
            if (dto.Price.HasValue && dto.Price.Value > 0) room.Price = dto.Price.Value;
            if (dto.Area.HasValue && dto.Area.Value > 0) room.SizeM2 = dto.Area.Value;
            else if (dto.SizeM2.HasValue && dto.SizeM2.Value > 0) room.SizeM2 = dto.SizeM2.Value;

            if (dto.MaxOccupants.HasValue && dto.MaxOccupants.Value > 0) room.MaxOccupants = dto.MaxOccupants.Value;
            else if (dto.MaxOccupantsSnake.HasValue && dto.MaxOccupantsSnake.Value > 0) room.MaxOccupants = dto.MaxOccupantsSnake.Value;

            if (!string.IsNullOrWhiteSpace(dto.Status) &&
                Enum.TryParse<RoomStatusEnum>(dto.Status, true, out var status))
            {
                room.Status = status;
            }

            if (dto.Images != null)
            {
                _context.RoomImages.RemoveRange(room.Images);
                var list = dto.Images;
                if (!string.IsNullOrWhiteSpace(dto.ThumbnailUrl) && !list.Contains(dto.ThumbnailUrl))
                {
                    list.Insert(0, dto.ThumbnailUrl);
                }
                for (int i = 0; i < list.Count; i++)
                {
                    _context.RoomImages.Add(new RoomImage
                    {
                        Id = Guid.NewGuid(),
                        RoomId = room.Id,
                        ImageUrl = list[i],
                        IsPrimary = (i == 0)
                    });
                }
            }

            if (dto.AmenityIds != null)
            {
                _context.RoomAmenities.RemoveRange(room.Amenities);
                foreach (var aid in dto.AmenityIds)
                {
                    if (Guid.TryParse(aid, out var amenityGuid))
                    {
                        var exists = await _context.Amenities.AnyAsync(a => a.Id == amenityGuid);
                        if (exists)
                        {
                            _context.RoomAmenities.Add(new RoomAmenity
                            {
                                RoomId = room.Id,
                                AmenityId = amenityGuid
                            });
                        }
                    }
                }
            }

            room.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            await SyncRentalAvailableRoomsAsync(room.RentalId);

            return await GetRoomPostDetailAsync(roomId);
        }

        public async Task<ApiResponse<bool>> DeleteRoomPostAsync(Guid roomId)
        {
            var room = await _context.Rooms.FirstOrDefaultAsync(r => r.Id == roomId);
            if (room == null)
            {
                return new ApiResponse<bool> { Success = false, Message = "Không tìm thấy phòng" };
            }

            var rentalId = room.RentalId;
            _context.Rooms.Remove(room);
            await _context.SaveChangesAsync();
            await SyncRentalAvailableRoomsAsync(rentalId);

            return new ApiResponse<bool> { Success = true, Data = true, Message = "Xóa phòng thành công" };
        }

        private async Task SyncRentalAvailableRoomsAsync(Guid rentalId)
        {
            var rental = await _context.Rentals.FirstOrDefaultAsync(r => r.Id == rentalId);
            if (rental == null) return;

            rental.AvailableRooms = await _context.Rooms
                .CountAsync(rm => rm.RentalId == rentalId && rm.Status == RoomStatusEnum.AVAILABLE);
            rental.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        // ==================== 3. PREORDERS / REQUESTS ====================

        public async Task<ApiResponse<List<LandlordRentalRequestDto>>> GetLandlordRequestsAsync(
            string? status = null,
            string? search = null,
            int page = 1,
            int limit = 20)
        {
            var landlordId = GetEffectiveLandlordId();

            var query = _context.Preorders
                .AsNoTracking()
                .Include(p => p.User)
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                .Where(p => p.Room.Rental.OwnerId == landlordId);

            if (!string.IsNullOrWhiteSpace(status) && status.ToLower() != "all")
            {
                if (Enum.TryParse<PreorderStatusEnum>(status, true, out var st))
                {
                    query = query.Where(p => p.Status == st);
                }
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(p => p.User.FullName.ToLower().Contains(s) ||
                                         p.Room.Title.ToLower().Contains(s) ||
                                         p.Room.Rental.Title.ToLower().Contains(s));
            }

            page = Math.Max(1, page);
            limit = Math.Max(1, limit);

            var items = await query
                .OrderByDescending(p => p.CreatedAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var dtos = items.Select(p => new LandlordRentalRequestDto
            {
                Id = p.Id,
                UserId = p.UserId,
                RoomId = p.RoomId,
                SourceType = "PREORDER",
                Status = p.Status.ToString(),
                PaymentStatus = p.PaymentStatus.ToString(),
                DepositAmount = p.DepositAmount,
                CreatedAt = p.CreatedAt,
                User = new LandlordRequestUserDto
                {
                    Id = p.User.Id,
                    FullName = p.User.FullName,
                    Email = p.User.Email,
                    Phone = p.User.Phone,
                    AvatarUrl = p.User.AvatarUrl
                },
                Room = new LandlordRequestRoomDto
                {
                    Id = p.Room.Id,
                    RoomName = p.Room.RoomName ?? p.Room.Title,
                    Price = p.Room.Price
                },
                Rental = new LandlordRequestRentalDto
                {
                    Id = p.Room.Rental.Id,
                    Title = p.Room.Rental.Title
                }
            }).ToList();

            return new ApiResponse<List<LandlordRentalRequestDto>>
            {
                Success = true,
                Data = dtos
            };
        }

        public async Task<ApiResponse<bool>> ConfirmPreorderAsync(Guid preorderId)
        {
            var preorder = await _context.Preorders
                .Include(p => p.Room)
                .FirstOrDefaultAsync(p => p.Id == preorderId);

            if (preorder == null)
            {
                return new ApiResponse<bool> { Success = false, Message = "Không tìm thấy yêu cầu" };
            }

            preorder.Status = PreorderStatusEnum.CONFIRMED;
            preorder.UpdatedAt = DateTime.UtcNow;

            // When preorder is confirmed, room status can be marked as RENTED
            if (preorder.Room != null)
            {
                preorder.Room.Status = RoomStatusEnum.RENTED;
            }

            await _context.SaveChangesAsync();
            if (preorder.Room != null)
            {
                await SyncRentalAvailableRoomsAsync(preorder.Room.RentalId);
            }

            return new ApiResponse<bool> { Success = true, Data = true, Message = "Duyệt yêu cầu thành công" };
        }

        public async Task<ApiResponse<bool>> RejectPreorderAsync(Guid preorderId, string? reason = null)
        {
            var preorder = await _context.Preorders.FirstOrDefaultAsync(p => p.Id == preorderId);
            if (preorder == null)
            {
                return new ApiResponse<bool> { Success = false, Message = "Không tìm thấy yêu cầu" };
            }

            preorder.Status = PreorderStatusEnum.CANCELLED;
            preorder.CancelReason = reason;
            preorder.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new ApiResponse<bool> { Success = true, Data = true, Message = "Từ chối yêu cầu thành công" };
        }

        // ==================== 4. FEEDBACK / REVIEWS ====================

        public async Task<ApiResponse<object>> GetLandlordReviewsAsync(
            int page = 1,
            int limit = 10,
            string? status = null,
            string? sortBy = null)
        {
            var landlordId = GetEffectiveLandlordId();

            var query = _context.Feedbacks
                .AsNoTracking()
                .Include(f => f.User)
                .Include(f => f.Room)
                    .ThenInclude(r => r.Rental)
                .Where(f => f.Room.Rental.OwnerId == landlordId);

            if (!string.IsNullOrWhiteSpace(status) && status.ToLower() != "all")
            {
                if (Enum.TryParse<ReviewStatusEnum>(status, true, out var st))
                {
                    query = query.Where(f => f.Status == st);
                }
            }

            query = (sortBy?.Trim().ToLowerInvariant()) switch
            {
                "rating" or "rating_desc" => query.OrderByDescending(f => f.Rating).ThenByDescending(f => f.CreatedAt),
                "rating_asc" => query.OrderBy(f => f.Rating).ThenByDescending(f => f.CreatedAt),
                "oldest" => query.OrderBy(f => f.CreatedAt),
                _ => query.OrderByDescending(f => f.CreatedAt),
            };

            var total = await query.CountAsync();
            page = Math.Max(1, page);
            limit = Math.Max(1, limit);

            var feedbacks = await query
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();

            var reviews = feedbacks.Select(f => new LandlordReviewItemDto
            {
                Id = f.Id,
                RatingOverall = f.Rating,
                CleanlinessRating = f.CleanlinessRating,
                LocationRating = f.LocationRating,
                ValueRating = f.ValueRating,
                LandlordRating = f.LandlordRating,
                Comment = f.Comment ?? string.Empty,
                Reviewer = new LandlordReviewerDto
                {
                    Id = f.User.Id,
                    FullName = f.User.FullName,
                    AvatarUrl = f.User.AvatarUrl
                },
                Room = new LandlordReviewRoomDto
                {
                    Id = f.Room.Id,
                    RoomName = f.Room.RoomName ?? f.Room.Title
                },
                Status = f.Status.ToString(),
                CreatedAt = f.CreatedAt,
                LandlordReply = f.LandlordReply,
                RepliedAt = f.RepliedAt
            }).ToList();

            var result = new
            {
                reviews = reviews,
                total = total,
                page = page,
                limit = limit,
                hasMore = (page * limit) < total
            };

            return new ApiResponse<object>
            {
                Success = true,
                Data = result
            };
        }

        public async Task<ApiResponse<bool>> ReplyReviewAsync(Guid feedbackId, string content)
        {
            var feedback = await _context.Feedbacks.FirstOrDefaultAsync(f => f.Id == feedbackId);
            if (feedback == null)
            {
                return new ApiResponse<bool> { Success = false, Message = "Không tìm thấy đánh giá" };
            }

            feedback.LandlordReply = content;
            feedback.RepliedAt = DateTime.UtcNow;
            feedback.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new ApiResponse<bool> { Success = true, Data = true, Message = "Đã phản hồi đánh giá thành công" };
        }

        public async Task<ApiResponse<bool>> DeleteReviewAsync(Guid feedbackId)
        {
            var landlordId = GetEffectiveLandlordId();
            var feedback = await _context.Feedbacks
                .Include(f => f.Room)
                    .ThenInclude(r => r.Rental)
                .FirstOrDefaultAsync(f => f.Id == feedbackId);

            if (feedback == null)
            {
                return new ApiResponse<bool> { Success = false, Message = "Không tìm thấy đánh giá" };
            }

            if (feedback.Room?.Rental == null || feedback.Room.Rental.OwnerId != landlordId)
            {
                return new ApiResponse<bool> { Success = false, Message = "Bạn không có quyền xóa đánh giá này" };
            }

            _context.Feedbacks.Remove(feedback);
            await _context.SaveChangesAsync();

            return new ApiResponse<bool> { Success = true, Data = true, Message = "Đã xóa đánh giá thành công" };
        }

        // ==================== 5. DASHBOARD STATS & METRICS ====================

        public async Task<ApiResponse<LandlordDashboardStatsDto>> GetLandlordDashboardStatsAsync(
            string? month = null,
            string? startMonth = null,
            string? endMonth = null)
        {
            if (!TryResolveMonthRangeUtc(month, startMonth, endMonth, out var fromUtc, out var toUtcExclusive, out var errorMessage))
            {
                return new ApiResponse<LandlordDashboardStatsDto> { Success = false, Message = errorMessage };
            }

            var landlordId = GetEffectiveLandlordId();

            var rentalsQuery = _context.Rentals.Where(r => r.OwnerId == landlordId);
            var roomsQuery = _context.Rooms
                .Include(r => r.Rental)
                .Where(r => r.Rental.OwnerId == landlordId);
            var preordersQuery = _context.Preorders
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                .Where(p => p.Room.Rental.OwnerId == landlordId);
            var reviewsQuery = _context.Feedbacks
                .Include(f => f.Room)
                    .ThenInclude(r => r.Rental)
                .Where(f => f.Room.Rental.OwnerId == landlordId);

            if (fromUtc.HasValue && toUtcExclusive.HasValue)
            {
                rentalsQuery = rentalsQuery.Where(r => r.CreatedAt >= fromUtc.Value && r.CreatedAt < toUtcExclusive.Value);
                roomsQuery = roomsQuery.Where(r => r.CreatedAt >= fromUtc.Value && r.CreatedAt < toUtcExclusive.Value);
                preordersQuery = preordersQuery.Where(p => p.CreatedAt >= fromUtc.Value && p.CreatedAt < toUtcExclusive.Value);
                reviewsQuery = reviewsQuery.Where(f => f.CreatedAt >= fromUtc.Value && f.CreatedAt < toUtcExclusive.Value);
            }

            var rentals = await rentalsQuery.ToListAsync();
            var rooms = await roomsQuery.ToListAsync();
            var preorders = await preordersQuery.ToListAsync();
            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == landlordId);
            var reviews = await reviewsQuery.ToListAsync();

            var totalRevenue = rooms.Where(r => r.Status == RoomStatusEnum.RENTED).Sum(r => r.Price);

            var stats = new LandlordDashboardStatsDto
            {
                TotalProperties = rentals.Count,
                TotalRooms = rooms.Count,
                OccupiedRooms = rooms.Count(r => r.Status == RoomStatusEnum.RENTED),
                AvailableRooms = rooms.Count(r => r.Status == RoomStatusEnum.AVAILABLE),
                TotalRevenueMonth = totalRevenue,
                PendingRequests = preorders.Count(p => p.Status == PreorderStatusEnum.PENDING),

                Rentals = new RentalStatsGroup
                {
                    Total = rentals.Count,
                    ByStatus = new RentalByStatus
                    {
                        AVAILABLE = rentals.Count(r => r.Status == RentalStatusEnum.AVAILABLE),
                        UNAVAILABLE = rentals.Count(r => r.Status == RentalStatusEnum.UNAVAILABLE),
                        HIDDEN = rentals.Count(r => r.Status == RentalStatusEnum.HIDDEN),
                        PENDING = rentals.Count(r => r.Status == RentalStatusEnum.PENDING),
                        SUSPEND = rentals.Count(r => r.Status == RentalStatusEnum.SUSPEND),
                        VIOLATE = rentals.Count(r => r.Status == RentalStatusEnum.VIOLATE),
                    }
                },
                Rooms = new RoomStatsGroup
                {
                    Total = rooms.Count,
                    ByStatus = new RoomByStatus
                    {
                        AVAILABLE = rooms.Count(r => r.Status == RoomStatusEnum.AVAILABLE),
                        RENTED = rooms.Count(r => r.Status == RoomStatusEnum.RENTED),
                        PENDING = rooms.Count(r => r.Status == RoomStatusEnum.PENDING),
                        MAINTENANCE = rooms.Count(r => r.Status == RoomStatusEnum.MAINTENANCE),
                        NEARLY_AVAILABLE = 0,
                    }
                },
                Wallet = new WalletStatsGroup
                {
                    Balance = wallet?.Balance ?? 0
                },
                Feedback = new FeedbackStatsGroup
                {
                    Total = reviews.Count,
                    AverageRating = reviews.Count > 0 ? Math.Round(reviews.Average(r => (double)r.Rating), 1) : 5.0
                },
                Preorders = new PreorderStatsGroup
                {
                    Total = preorders.Count,
                    ByStatus = new PreorderByStatus
                    {
                        PENDING = preorders.Count(p => p.Status == PreorderStatusEnum.PENDING),
                        CONFIRMED = preorders.Count(p => p.Status == PreorderStatusEnum.CONFIRMED),
                        CANCELLED = preorders.Count(p => p.Status == PreorderStatusEnum.CANCELLED),
                        EXPIRED = preorders.Count(p => p.Status == PreorderStatusEnum.EXPIRED),
                    }
                }
            };

            return new ApiResponse<LandlordDashboardStatsDto>
            {
                Success = true,
                Data = stats
            };
        }

        public async Task<ApiResponse<LandlordPerformanceMetricsDto>> GetLandlordPerformanceMetricsAsync(
            string? month = null,
            string? startMonth = null,
            string? endMonth = null)
        {
            if (!TryResolveMonthRangeUtc(month, startMonth, endMonth, out var fromUtc, out var toUtcExclusive, out var errorMessage))
            {
                return new ApiResponse<LandlordPerformanceMetricsDto> { Success = false, Message = errorMessage };
            }

            var landlordId = GetEffectiveLandlordId();

            var roomsQuery = _context.Rooms
                .Include(r => r.Rental)
                .Where(r => r.Rental.OwnerId == landlordId);
            var reviewsQuery = _context.Feedbacks
                .Include(f => f.Room)
                    .ThenInclude(r => r.Rental)
                .Where(f => f.Room.Rental.OwnerId == landlordId);
            var preordersQuery = _context.Preorders
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                .Where(p => p.Room.Rental.OwnerId == landlordId);

            if (fromUtc.HasValue && toUtcExclusive.HasValue)
            {
                roomsQuery = roomsQuery.Where(r => r.CreatedAt >= fromUtc.Value && r.CreatedAt < toUtcExclusive.Value);
                reviewsQuery = reviewsQuery.Where(f => f.CreatedAt >= fromUtc.Value && f.CreatedAt < toUtcExclusive.Value);
                preordersQuery = preordersQuery.Where(p => p.CreatedAt >= fromUtc.Value && p.CreatedAt < toUtcExclusive.Value);
            }

            var rooms = await roomsQuery.ToListAsync();
            var totalRooms = rooms.Count;
            var occupiedRooms = rooms.Count(r => r.Status == RoomStatusEnum.RENTED);
            var occupancyRate = totalRooms > 0 ? Math.Round((double)occupiedRooms / totalRooms * 100, 1) : 0;

            var reviews = await reviewsQuery.ToListAsync();
            var preorders = await preordersQuery.ToListAsync();

            var activePreorders = preorders.Count(p => p.Status == PreorderStatusEnum.CONFIRMED);
            var cancelledPreorders = preorders.Count(p => p.Status == PreorderStatusEnum.CANCELLED);
            var totalPreorders = preorders.Count;

            var monthlyRevenue = rooms.Where(r => r.Status == RoomStatusEnum.RENTED).Sum(r => r.Price);

            var metrics = new LandlordPerformanceMetricsDto
            {
                OccupancyRate = occupancyRate,
                ResponseRate = 98.0,
                AverageRating = reviews.Count > 0 ? Math.Round(reviews.Average(r => (double)r.Rating), 1) : 5.0,
                TotalReviews = reviews.Count,
                CancellationRate = totalPreorders > 0 ? Math.Round((double)cancelledPreorders / totalPreorders * 100, 1) : 0,
                ConversionRate = totalPreorders > 0 ? Math.Round((double)activePreorders / totalPreorders * 100, 1) : 85.0,
                Revenue = new PerformanceRevenue
                {
                    ThisMonth = monthlyRevenue,
                    Total = monthlyRevenue * 6
                },
                BookingStats = new PerformanceBookingStats
                {
                    Active = activePreorders,
                    Cancelled = cancelledPreorders,
                    Total = totalPreorders
                }
            };

            return new ApiResponse<LandlordPerformanceMetricsDto>
            {
                Success = true,
                Data = metrics
            };
        }

        public async Task<ApiResponse<List<TopSearchedRoomDto>>> GetTopSearchedRoomsAsync(int limit = 5)
        {
            var landlordId = GetEffectiveLandlordId();

            var rooms = await _context.Rooms
                .AsNoTracking()
                .Include(r => r.Images)
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Where(r => r.Rental.OwnerId == landlordId)
                .OrderByDescending(r => r.SearchCount)
                .Take(limit)
                .ToListAsync();

            var dtos = rooms.Select(r => new TopSearchedRoomDto
            {
                Id = r.Id,
                Name = r.RoomName ?? r.Title,
                Price = r.Price,
                SearchCount = r.SearchCount,
                Image = r.Images.FirstOrDefault()?.ImageUrl,
                RentalTitle = r.Rental?.Title ?? string.Empty,
                Location = r.Rental?.Location != null ? new LandlordRentalLocationDto
                {
                    Id = r.Rental.Location.Id,
                    Address = r.Rental.Location.Address,
                    District = r.Rental.Location.District,
                    City = r.Rental.Location.City
                } : new LandlordRentalLocationDto()
            }).ToList();

            return new ApiResponse<List<TopSearchedRoomDto>>
            {
                Success = true,
                Data = dtos
            };
        }

        private static bool TryResolveMonthRangeUtc(
            string? month,
            string? startMonth,
            string? endMonth,
            out DateTime? fromUtc,
            out DateTime? toUtcExclusive,
            out string errorMessage)
        {
            fromUtc = null;
            toUtcExclusive = null;
            errorMessage = string.Empty;

            var effectiveStart = !string.IsNullOrWhiteSpace(startMonth) ? startMonth : month;
            var effectiveEnd = !string.IsNullOrWhiteSpace(endMonth) ? endMonth : effectiveStart;

            if (string.IsNullOrWhiteSpace(effectiveStart) && string.IsNullOrWhiteSpace(effectiveEnd))
            {
                return true;
            }

            if (string.IsNullOrWhiteSpace(effectiveStart)) effectiveStart = effectiveEnd;
            if (string.IsNullOrWhiteSpace(effectiveEnd)) effectiveEnd = effectiveStart;

            if (!TryParseYearMonth(effectiveStart, out var startDate) || !TryParseYearMonth(effectiveEnd, out var endDate))
            {
                errorMessage = "Định dạng tháng không hợp lệ (YYYY-MM).";
                return false;
            }

            if (startDate > endDate)
            {
                errorMessage = "Tháng bắt đầu không thể lớn hơn tháng kết thúc.";
                return false;
            }

            // Convert Vietnam (UTC+7) month boundaries to UTC to match DateTime.UtcNow timestamps.
            fromUtc = startDate.AddHours(-7);
            toUtcExclusive = endDate.AddMonths(1).AddHours(-7);
            return true;
        }

        private static bool TryParseYearMonth(string? raw, out DateTime monthStart)
        {
            monthStart = default;
            if (string.IsNullOrWhiteSpace(raw)) return false;
            var parts = raw.Trim().Split('-');
            if (parts.Length != 2) return false;
            if (!int.TryParse(parts[0], out var year) || !int.TryParse(parts[1], out var month)) return false;
            if (year < 2000 || year > 2100 || month < 1 || month > 12) return false;
            monthStart = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Unspecified);
            return true;
        }
    }
}
