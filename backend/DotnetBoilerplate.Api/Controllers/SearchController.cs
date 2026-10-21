using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Search;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    /// <summary>
    /// Image / voice search. GET /search/recommend, /search/advanced and /search/nearby are served by RoomsController.
    /// </summary>
    [ApiController]
    [Route("search")]
    [Route("api/search")]
    public class SearchController : ControllerBase
    {
        private readonly IRoomSearchService _roomSearchService;

        public SearchController(IRoomSearchService roomSearchService)
        {
            _roomSearchService = roomSearchService;
        }

        [HttpPost("by-image")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> SearchByImage(
            IFormFile? file,
            [FromForm(Name = "text_hint")] string? textHint,
            [FromForm(Name = "q")] string? q,
            [FromForm(Name = "city")] string? city,
            [FromForm(Name = "district")] string? district,
            [FromForm(Name = "address")] string? address,
            [FromForm(Name = "minPrice")] decimal? minPrice,
            [FromForm(Name = "maxPrice")] decimal? maxPrice,
            [FromForm(Name = "roomType")] string? roomType,
            [FromForm(Name = "minArea")] decimal? minArea,
            [FromForm(Name = "maxArea")] decimal? maxArea,
            [FromForm(Name = "amenities")] string? amenities,
            [FromForm(Name = "lat")] double? lat,
            [FromForm(Name = "lng")] double? lng)
        {
            var request = new ImageSearchRequestDto
            {
                TextHint = textHint,
                Q = q,
                City = city,
                District = district,
                Address = address,
                MinPrice = minPrice,
                MaxPrice = maxPrice,
                RoomType = roomType,
                MinArea = minArea,
                MaxArea = maxArea,
                Amenities = amenities,
                Lat = lat,
                Lng = lng
            };

            var result = await _roomSearchService.SearchByImageAsync(file, request);
            return Ok(result);
        }

        [HttpGet("by-text")]
        public async Task<IActionResult> SearchByText([FromQuery] string? q)
        {
            var result = await _roomSearchService.SearchByTextAsync(q);
            return Ok(result);
        }

        [HttpPost("transcribe")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> Transcribe(IFormFile? file)
        {
            var result = await _roomSearchService.TranscribeAsync(file);
            return Ok(result);
        }
    }
}
