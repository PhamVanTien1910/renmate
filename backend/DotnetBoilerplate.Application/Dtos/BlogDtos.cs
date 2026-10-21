using System;
using System.Collections.Generic;

namespace DotnetBoilerplate.Application.Dtos
{
    public class BlogAuthorDto
    {
        public Guid Id { get; set; }
        public string? FullName { get; set; }
        public string? Email { get; set; }
        public string? AvatarUrl { get; set; }
    }

    public class BlogCategoryDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public string Slug { get; set; } = null!;
    }

    public class BlogTagDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public string Slug { get; set; } = null!;
    }

    public class BlogPostItemDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string Slug { get; set; } = null!;
        public string? Excerpt { get; set; }
        public string Content { get; set; } = null!;
        public string? CoverImageUrl { get; set; }
        public string Status { get; set; } = "DRAFT";
        public DateTime? PublishedAt { get; set; }
        public DateTime? CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public BlogAuthorDto? Author { get; set; }
        public BlogCategoryDto? Category { get; set; }
        public List<BlogTagDto> Tags { get; set; } = new();
    }

    public class BlogPostFilterDto
    {
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 10;
        public string? Search { get; set; }
        public string? Category { get; set; }
        public string? Tag { get; set; }
    }

    public class AdminBlogPostFilterDto
    {
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 10;
        public string? Search { get; set; }
        public string? Status { get; set; }
    }

    public class CreateBlogPostDto
    {
        public string Title { get; set; } = null!;
        public string? Slug { get; set; }
        public string? Excerpt { get; set; }
        public string Content { get; set; } = null!;
        public string? CoverImageUrl { get; set; }
        public string? Status { get; set; }
        public DateTime? PublishedAt { get; set; }
        public string? CategoryName { get; set; }
        public List<string>? TagNames { get; set; }
    }

    public class UpdateBlogPostDto
    {
        public string? Title { get; set; }
        public string? Slug { get; set; }
        public string? Excerpt { get; set; }
        public string? Content { get; set; }
        public string? CoverImageUrl { get; set; }
        public string? Status { get; set; }
        public DateTime? PublishedAt { get; set; }
        public string? CategoryName { get; set; }
        public List<string>? TagNames { get; set; }
    }
}
