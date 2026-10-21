using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications.Locations;

namespace DotnetBoilerplate.Application.Services.Locations
{
    public class LocationService : ILocationService
    {
        private readonly ILocationRepository _locationRepository;
        private readonly IUnitOfWork _unitOfWork;

        public LocationService(ILocationRepository locationRepository, IUnitOfWork unitOfWork)
        {
            _locationRepository = locationRepository;
            _unitOfWork = unitOfWork;
        }

        public async Task<ApiResponse<List<LocationDto>>> GetLocationsAsync(string? city = null)
        {
            LocationByCitySpecification? spec = null;
            if (!string.IsNullOrWhiteSpace(city))
            {
                spec = new LocationByCitySpecification(city);
            }

            var locations = await _locationRepository.ToListAsync(
                spec: spec,
                orderBy: q => q.OrderBy(l => l.City).ThenBy(l => l.District)
            );

            var dtos = locations.Select(l => new LocationDto
            {
                Id = l.Id,
                Address = l.Address,
                District = l.District,
                City = l.City,
                Latitude = l.Latitude,
                Longitude = l.Longitude,
                CreatedAt = l.CreatedAt
            }).ToList();

            return ApiResponse<List<LocationDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<List<string>>> GetCitiesAsync()
        {
            var cities = await _locationRepository.GetDistinctCitiesAsync();
            return ApiResponse<List<string>>.Ok(cities);
        }

        public async Task<ApiResponse<LocationDto>> CreateLocationAsync(CreateLocationDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Address))
            {
                return ApiResponse<LocationDto>.Fail("Địa chỉ không được để trống");
            }

            var location = new Location
            {
                Id = Guid.NewGuid(),
                Address = dto.Address.Trim(),
                District = !string.IsNullOrWhiteSpace(dto.District) ? dto.District.Trim() : "Hải Châu",
                City = !string.IsNullOrWhiteSpace(dto.City) ? dto.City.Trim() : "Đà Nẵng",
                Latitude = dto.Latitude,
                Longitude = dto.Longitude,
                CreatedAt = DateTime.UtcNow
            };

            await _locationRepository.AddAsync(location);
            await _unitOfWork.SaveChangesAsync();

            var resultDto = new LocationDto
            {
                Id = location.Id,
                Address = location.Address,
                District = location.District,
                City = location.City,
                Latitude = location.Latitude,
                Longitude = location.Longitude,
                CreatedAt = location.CreatedAt
            };

            return ApiResponse<LocationDto>.Ok(resultDto, "Tạo địa điểm thành công");
        }

        public async Task<ApiResponse<bool>> UpdateLocationAsync(Guid id, UpdateLocationDto dto)
        {
            var location = await _locationRepository.GetByIdAsync(id);
            if (location == null)
            {
                return ApiResponse<bool>.Fail("Không tìm thấy địa điểm");
            }

            if (!string.IsNullOrWhiteSpace(dto.Address))
            {
                location.Address = dto.Address.Trim();
            }
            if (!string.IsNullOrWhiteSpace(dto.District))
            {
                location.District = dto.District.Trim();
            }
            if (!string.IsNullOrWhiteSpace(dto.City))
            {
                location.City = dto.City.Trim();
            }
            if (dto.Latitude.HasValue)
            {
                location.Latitude = dto.Latitude.Value;
            }
            if (dto.Longitude.HasValue)
            {
                location.Longitude = dto.Longitude.Value;
            }

            _locationRepository.Update(location);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "Cập nhật địa điểm thành công");
        }

        public async Task<ApiResponse<bool>> DeleteLocationAsync(Guid id)
        {
            var location = await _locationRepository.GetByIdAsync(id);
            if (location == null)
            {
                return ApiResponse<bool>.Fail("Không tìm thấy địa điểm");
            }

            _locationRepository.Delete(location);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "Xóa địa điểm thành công");
        }
    }
}
