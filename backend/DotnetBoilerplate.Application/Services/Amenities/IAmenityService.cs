using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Amenities
{
    public interface IAmenityService
    {
        Task<ApiResponse<List<AmenityDto>>> GetAmenitiesAsync();
        Task<ApiResponse<AmenityDto>> CreateAmenityAsync(CreateAmenityDto dto);
        Task<ApiResponse<bool>> UpdateAmenityAsync(Guid id, UpdateAmenityDto dto);
        Task<ApiResponse<bool>> DeleteAmenityAsync(Guid id);
    }
}
