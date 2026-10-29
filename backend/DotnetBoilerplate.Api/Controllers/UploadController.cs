using System.Threading.Tasks;
using DotnetBoilerplate.Application.Services.Upload;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("upload")]
    [Route("api/upload")]
    public class UploadController : ControllerBase
    {
        private readonly IUploadService _uploadService;

        public UploadController(IUploadService uploadService)
        {
            _uploadService = uploadService;
        }

        [HttpPost("image")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadImage([FromForm] IFormFile? file)
        {
            if (file == null && Request.Form.Files.Count > 0)
            {
                file = Request.Form.Files[0];
            }

            var result = await _uploadService.UploadImageAsync(file);
            if (!result.Success)
            {
                return BadRequest(result);
            }

            return Ok(new
            {
                success = true,
                url = result.Data?.Url,
                message = result.Message
            });
        }

        [HttpPost("file")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadFile([FromForm] IFormFile? file)
        {
            if (file == null && Request.Form.Files.Count > 0)
            {
                file = Request.Form.Files[0];
            }

            var result = await _uploadService.UploadFileAsync(file);
            if (!result.Success)
            {
                return BadRequest(result);
            }

            return Ok(new
            {
                success = true,
                url = result.Data?.Url,
                message = result.Message
            });
        }

        [HttpPost("rental-image")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadRentalImage([FromForm] IFormFile? file)
        {
            if (file == null && Request.Form.Files.Count > 0)
            {
                file = Request.Form.Files[0];
            }

            var result = await _uploadService.UploadRentalImageAsync(file);
            if (!result.Success)
            {
                return BadRequest(result);
            }

            return Ok(new
            {
                success = true,
                url = result.Data?.Url,
                message = result.Message
            });
        }
    }
}
