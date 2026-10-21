using System;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Amenities;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("amenities")]
    [Route("api/amenities")]
    public class AmenitiesController : ControllerBase
    {
        private readonly IAmenityService _amenityService;

        public AmenitiesController(IAmenityService amenityService)
        {
            _amenityService = amenityService;
        }

        [HttpGet]
        [HttpGet("/rooms/amenities")]
        [HttpGet("/api/rooms/amenities")]
        public async Task<IActionResult> GetAmenities()
        {
            var result = await _amenityService.GetAmenitiesAsync();
            return Ok(result);
        }

        [HttpPost]
        public async Task<IActionResult> CreateAmenity([FromBody] CreateAmenityDto dto)
        {
            var result = await _amenityService.CreateAmenityAsync(dto);
            if (!result.Success)
            {
                return BadRequest(result);
            }
            return Ok(result);
        }

        [HttpPatch("{id:guid}")]
        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateAmenity(Guid id, [FromBody] UpdateAmenityDto dto)
        {
            var result = await _amenityService.UpdateAmenityAsync(id, dto);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteAmenity(Guid id)
        {
            var result = await _amenityService.DeleteAmenityAsync(id);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }
    }
}
