using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Locations
{
    public interface ILocationService
    {
        Task<ApiResponse<List<LocationDto>>> GetLocationsAsync(string? city = null);
        Task<ApiResponse<List<string>>> GetCitiesAsync();
        Task<ApiResponse<LocationDto>> CreateLocationAsync(CreateLocationDto dto);
        Task<ApiResponse<bool>> UpdateLocationAsync(Guid id, UpdateLocationDto dto);
        Task<ApiResponse<bool>> DeleteLocationAsync(Guid id);
    }
}
