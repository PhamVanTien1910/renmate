using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications.Amenities;

namespace DotnetBoilerplate.Application.Services.Amenities
{
    public class AmenityService : IAmenityService
    {
        private readonly IAmenityRepository _amenityRepository;
        private readonly IUnitOfWork _unitOfWork;

        public AmenityService(IAmenityRepository amenityRepository, IUnitOfWork unitOfWork)
        {
            _amenityRepository = amenityRepository;
            _unitOfWork = unitOfWork;
        }

        public async Task<ApiResponse<List<AmenityDto>>> GetAmenitiesAsync()
        {
            var amenities = await _amenityRepository.ToListAsync(
                orderBy: q => q.OrderBy(a => a.Name)
            );

            var dtos = amenities.Select(a => new AmenityDto
            {
                Id = a.Id,
                Name = a.Name,
                Icon = a.Icon
            }).ToList();

            return ApiResponse<List<AmenityDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<AmenityDto>> CreateAmenityAsync(CreateAmenityDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
            {
                return ApiResponse<AmenityDto>.Fail("Tên tiện ích không được để trống");
            }

            var trimmedName = dto.Name.Trim();
            var exists = await _amenityRepository.ExistsAsync(new AmenityByNameSpecification(trimmedName));
            if (exists)
            {
                return ApiResponse<AmenityDto>.Fail("Tiện ích này đã tồn tại");
            }

            var amenity = new Amenity
            {
                Id = Guid.NewGuid(),
                Name = trimmedName
            };

            await _amenityRepository.AddAsync(amenity);
            await _unitOfWork.SaveChangesAsync();

            var resultDto = new AmenityDto
            {
                Id = amenity.Id,
                Name = amenity.Name,
                Icon = amenity.Icon
            };

            return ApiResponse<AmenityDto>.Ok(resultDto, "Tạo tiện ích thành công");
        }

        public async Task<ApiResponse<bool>> UpdateAmenityAsync(Guid id, UpdateAmenityDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
            {
                return ApiResponse<bool>.Fail("Tên tiện ích không được để trống");
            }

            var amenity = await _amenityRepository.GetByIdAsync(id);
            if (amenity == null)
            {
                return ApiResponse<bool>.Fail("Không tìm thấy tiện ích");
            }

            amenity.Name = dto.Name.Trim();
            _amenityRepository.Update(amenity);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "Cập nhật tiện ích thành công");
        }

        public async Task<ApiResponse<bool>> DeleteAmenityAsync(Guid id)
        {
            var amenity = await _amenityRepository.GetByIdAsync(id);
            if (amenity == null)
            {
                return ApiResponse<bool>.Fail("Không tìm thấy tiện ích");
            }

            _amenityRepository.Delete(amenity);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "Xóa tiện ích thành công");
        }
    }
}
