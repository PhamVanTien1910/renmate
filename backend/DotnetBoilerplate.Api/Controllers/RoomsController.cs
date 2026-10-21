using System;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Landlord;
using DotnetBoilerplate.Application.Services.Bookings;
using DotnetBoilerplate.Application.Services.Catalog;
using DotnetBoilerplate.Application.Services.Contracts;
using DotnetBoilerplate.Application.Services.Rooms;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("rooms")]
    [Route("api/rooms")]
    public class RoomsController : ControllerBase
    {
        private readonly IRoomQueryService _roomQueryService;
        private readonly ICatalogService _catalogService;
        private readonly IBookingService _bookingService;
        private readonly ILandlordService _landlordService;
        private readonly IRoomTenancyService _roomTenancyService;

        public RoomsController(IRoomQueryService roomQueryService, ICatalogService catalogService, IBookingService bookingService, ILandlordService landlordService, IRoomTenancyService roomTenancyService)
        {
            _roomQueryService = roomQueryService;
            _catalogService = catalogService;
            _bookingService = bookingService;
            _landlordService = landlordService;
            _roomTenancyService = roomTenancyService;
        }

        [HttpGet]
        [HttpGet("/public/search")]
        [HttpGet("/api/public/search")]
        [HttpGet("/search/recommend")]
        [HttpGet("/api/search/recommend")]
        [HttpGet("/search/advanced")]
        [HttpGet("/api/search/advanced")]
        [HttpGet("/search/nearby")]
        [HttpGet("/api/search/nearby")]
        public async Task<IActionResult> GetRooms(
            [FromQuery] RoomFilterDto filter,
            [FromQuery(Name = "rental_id")] string? rentalId,
            [FromQuery(Name = "includeAllStatuses")] bool? includeAllStatuses)
        {
            // If rental_id is supplied, this is a landlord request for rooms in that rental
            if (!string.IsNullOrWhiteSpace(rentalId) && Guid.TryParse(rentalId, out var rentalGuid))
            {
                var landlordRooms = await _landlordService.GetRoomsByRentalAsync(rentalGuid, includeAllStatuses ?? true);
                return Ok(landlordRooms);
            }

            var result = await _roomQueryService.GetRoomsAsync(filter);
            return Ok(result);
        }

        [HttpPost]
        public async Task<IActionResult> CreateRoom([FromBody] CreateRoomPostDto dto)
        {
            var result = await _landlordService.CreateRoomPostAsync(dto);
            if (!result.Success)
            {
                return BadRequest(result);
            }
            return Ok(result);
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateRoom(Guid id, [FromBody] UpdateRoomPostDto dto)
        {
            var result = await _landlordService.UpdateRoomPostAsync(id, dto);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteRoom(Guid id)
        {
            var result = await _landlordService.DeleteRoomPostAsync(id);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpGet("amenities")]
        public async Task<IActionResult> GetAmenities()
        {
            var result = await _catalogService.GetAmenitiesAsync();
            return Ok(result);
        }

        [HttpGet("my-bookings")]
        public async Task<IActionResult> GetMyBookings()
        {
            var result = await _bookingService.GetMyBookingsAsync();
            return Ok(result);
        }

        [HttpGet("rental-periods/{rentalPeriodId:guid}/landlord-peer")]
        public async Task<IActionResult> GetLandlordPeer(Guid rentalPeriodId)
        {
            var result = await _bookingService.GetLandlordPeerAsync(rentalPeriodId);
            return Ok(result);
        }

        [HttpGet("search-tenants")]
        public async Task<IActionResult> SearchTenants([FromQuery] string? q)
        {
            var result = await _roomTenancyService.SearchTenantsAsync(q);
            return Ok(result);
        }

        [HttpGet("{roomId:guid}/tenants")]
        public async Task<IActionResult> GetRoomTenants(Guid roomId)
        {
            var result = await _roomTenancyService.GetRoomTenantsAsync(roomId);
            return Ok(result);
        }

        [HttpPost("{roomId:guid}/contracts")]
        public async Task<IActionResult> CreateContract(Guid roomId, [FromBody] CreateRoomContractDto dto)
        {
            var result = await _roomTenancyService.CreateContractAsync(roomId, dto);
            return Ok(result);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetRoomById(Guid id)
        {
            // First check landlord service for room details (if landlord view)
            var landlordRoom = await _landlordService.GetRoomPostDetailAsync(id);
            if (landlordRoom.Success)
            {
                return Ok(landlordRoom);
            }

            var result = await _roomQueryService.GetRoomByIdAsync(id);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpGet("/public/room-types")]
        [HttpGet("/api/public/room-types")]
        public async Task<IActionResult> GetRoomTypes()
        {
            var result = await _catalogService.GetRoomTypesAsync();
            return Ok(result);
        }

        [HttpGet("/public/site-config")]
        [HttpGet("/api/public/site-config")]
        public async Task<IActionResult> GetSiteConfig()
        {
            var result = await _catalogService.GetSiteConfigAsync();
            return Ok(result);
        }
    }
}
