using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Blogs
{
    public interface IBlogService
    {
        Task<ApiResponse<List<BlogPostItemDto>>> GetPublicBlogPostsAsync(BlogPostFilterDto filter);
        Task<ApiResponse<BlogPostItemDto>> GetBlogPostBySlugAsync(string slug);
        Task<ApiResponse<List<BlogPostItemDto>>> GetAdminBlogPostsAsync(AdminBlogPostFilterDto filter);
        Task<ApiResponse<BlogPostItemDto>> CreateBlogPostAsync(CreateBlogPostDto dto);
        Task<ApiResponse<BlogPostItemDto>> UpdateBlogPostAsync(Guid id, UpdateBlogPostDto dto);
        Task<ApiResponse<bool>> DeleteBlogPostAsync(Guid id);
    }
}
