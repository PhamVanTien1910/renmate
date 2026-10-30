using System.Collections.Generic;
using System.Threading.Tasks;
using RentMate.Application.Dtos;
using RentMate.Application.Services.Translate;
using Microsoft.AspNetCore.Mvc;

namespace RentMate.Api.Controllers
{
    [ApiController]
    [Route("translate")]
    [Route("api/translate")]
    public class TranslateController : ControllerBase
    {
        private readonly ITranslateService _translateService;

        public TranslateController(ITranslateService translateService)
        {
            _translateService = translateService;
        }

        [HttpPost]
        public async Task<IActionResult> Translate([FromBody] TranslateRequestDto dto)
        {
            var result = await _translateService.TranslateBatchAsync(dto);
            return Ok(new
            {
                success = true,
                translations = result.Data?.Translations ?? new List<string>()
            });
        }
    }
}
