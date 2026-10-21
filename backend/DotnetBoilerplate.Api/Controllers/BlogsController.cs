using System;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Blogs;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("blogs")]
    [Route("api/blogs")]
    public class BlogsController : ControllerBase
    {
        private readonly IBlogService _blogService;

        public BlogsController(IBlogService blogService)
        {
            _blogService = blogService;
        }

        // ==========================================
        // PUBLIC BLOG ENDPOINTS
        // ==========================================

        [HttpGet]
        public async Task<IActionResult> GetPublicBlogPosts([FromQuery] BlogPostFilterDto filter)
        {
            var result = await _blogService.GetPublicBlogPostsAsync(filter);
            return Ok(result);
        }

        [HttpGet("admin/posts")]
        public async Task<IActionResult> GetAdminBlogPosts([FromQuery] AdminBlogPostFilterDto filter)
        {
            var result = await _blogService.GetAdminBlogPostsAsync(filter);
            return Ok(result);
        }

        [HttpPost("admin/posts")]
        public async Task<IActionResult> CreateBlogPost([FromBody] CreateBlogPostDto dto)
        {
            var result = await _blogService.CreateBlogPostAsync(dto);
            if (!result.Success)
            {
                return BadRequest(result);
            }
            return Ok(result);
        }

        [HttpPatch("admin/posts/{postId:guid}")]
        [HttpPut("admin/posts/{postId:guid}")]
        public async Task<IActionResult> UpdateBlogPost(Guid postId, [FromBody] UpdateBlogPostDto dto)
        {
            var result = await _blogService.UpdateBlogPostAsync(postId, dto);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpDelete("admin/posts/{postId:guid}")]
        public async Task<IActionResult> DeleteBlogPost(Guid postId)
        {
            var result = await _blogService.DeleteBlogPostAsync(postId);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpGet("{slug}")]
        public async Task<IActionResult> GetBlogPostBySlug(string slug)
        {
            var result = await _blogService.GetBlogPostBySlugAsync(slug);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }
    }
}
