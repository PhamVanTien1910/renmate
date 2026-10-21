using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Blogs;

namespace DotnetBoilerplate.Application.Services.Blogs
{
    public class BlogService : IBlogService
    {
        private static readonly Guid DefaultAdminId = Guid.Parse("33333333-3333-3333-3333-333333333333");

        private readonly IBlogPostRepository _blogPostRepository;
        private readonly IBlogCategoryRepository _categoryRepository;
        private readonly IBlogTagRepository _tagRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUserService _currentUserService;

        public BlogService(
            IBlogPostRepository blogPostRepository,
            IBlogCategoryRepository categoryRepository,
            IBlogTagRepository tagRepository,
            IUnitOfWork unitOfWork,
            ICurrentUserService currentUserService)
        {
            _blogPostRepository = blogPostRepository;
            _categoryRepository = categoryRepository;
            _tagRepository = tagRepository;
            _unitOfWork = unitOfWork;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<BlogPostItemDto>>> GetPublicBlogPostsAsync(BlogPostFilterDto filter)
        {
            var page = Math.Max(1, filter.Page);
            var limit = Math.Clamp(filter.Limit, 1, 100);

            Specification<BlogPost> spec = new BlogPostByStatusSpecification(BlogPostStatusEnum.PUBLISHED);

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                spec = spec.And(new BlogPostSearchSpecification(filter.Search));
            }
            if (!string.IsNullOrWhiteSpace(filter.Category))
            {
                spec = spec.And(new BlogPostCategorySpecification(filter.Category));
            }
            if (!string.IsNullOrWhiteSpace(filter.Tag))
            {
                spec = spec.And(new BlogPostTagSpecification(filter.Tag));
            }

            var pagedResult = await _blogPostRepository.GetPagedWithDetailsAsync(spec, page, limit);

            var dtos = pagedResult.Data?.Select(MapToDto).ToList() ?? new List<BlogPostItemDto>();

            var totalPages = (int)Math.Ceiling((double)pagedResult.Total / limit);
            if (totalPages == 0) totalPages = 1;

            var pagination = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = pagedResult.Total,
                Pages = totalPages
            };

            return ApiResponse<List<BlogPostItemDto>>.Ok(dtos, "Thành công", pagination);
        }

        public async Task<ApiResponse<BlogPostItemDto>> GetBlogPostBySlugAsync(string slug)
        {
            if (string.IsNullOrWhiteSpace(slug))
            {
                return ApiResponse<BlogPostItemDto>.Fail("Slug không hợp lệ");
            }

            var post = await _blogPostRepository.GetBySlugWithDetailsAsync(slug);
            if (post == null)
            {
                return ApiResponse<BlogPostItemDto>.Fail("Không tìm thấy bài viết");
            }

            return ApiResponse<BlogPostItemDto>.Ok(MapToDto(post));
        }

        public async Task<ApiResponse<List<BlogPostItemDto>>> GetAdminBlogPostsAsync(AdminBlogPostFilterDto filter)
        {
            var page = Math.Max(1, filter.Page);
            var limit = Math.Clamp(filter.Limit, 1, 100);

            Specification<BlogPost>? spec = null;

            if (!string.IsNullOrWhiteSpace(filter.Status) && Enum.TryParse<BlogPostStatusEnum>(filter.Status, true, out var statusEnum))
            {
                spec = new BlogPostByStatusSpecification(statusEnum);
            }

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var searchSpec = new BlogPostSearchSpecification(filter.Search);
                spec = spec == null ? searchSpec : spec.And(searchSpec);
            }

            var pagedResult = await _blogPostRepository.GetPagedWithDetailsAsync(spec, page, limit);

            var dtos = pagedResult.Data?.Select(MapToDto).ToList() ?? new List<BlogPostItemDto>();

            var totalPages = (int)Math.Ceiling((double)pagedResult.Total / limit);
            if (totalPages == 0) totalPages = 1;

            var pagination = new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = pagedResult.Total,
                Pages = totalPages
            };

            return ApiResponse<List<BlogPostItemDto>>.Ok(dtos, "Thành công", pagination);
        }

        public async Task<ApiResponse<BlogPostItemDto>> CreateBlogPostAsync(CreateBlogPostDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title))
            {
                return ApiResponse<BlogPostItemDto>.Fail("Tiêu đề không được để trống");
            }
            if (string.IsNullOrWhiteSpace(dto.Content))
            {
                return ApiResponse<BlogPostItemDto>.Fail("Nội dung không được để trống");
            }

            var authorId = _currentUserService.CurrentUserId ?? DefaultAdminId;

            var baseSlug = !string.IsNullOrWhiteSpace(dto.Slug)
                ? GenerateSlug(dto.Slug)
                : GenerateSlug(dto.Title);

            var slug = baseSlug;
            var existingBySlug = await _blogPostRepository.GetBySlugWithDetailsAsync(slug);
            if (existingBySlug != null)
            {
                slug = $"{baseSlug}-{Guid.NewGuid().ToString("N")[..6]}";
            }

            var status = BlogPostStatusEnum.PUBLISHED;
            if (!string.IsNullOrWhiteSpace(dto.Status) && Enum.TryParse<BlogPostStatusEnum>(dto.Status, true, out var parsedStatus))
            {
                status = parsedStatus;
            }

            var publishedAt = dto.PublishedAt ?? (status == BlogPostStatusEnum.PUBLISHED ? DateTime.UtcNow : (DateTime?)null);

            // Category resolution
            Guid? categoryId = null;
            if (!string.IsNullOrWhiteSpace(dto.CategoryName))
            {
                var catName = dto.CategoryName.Trim();
                var cat = await _categoryRepository.FristOrDefaultAsync(new BlogCategoryByNameSpecification(catName));
                if (cat == null)
                {
                    cat = new BlogCategory
                    {
                        Id = Guid.NewGuid(),
                        Name = catName,
                        Slug = GenerateSlug(catName),
                        CreatedAt = DateTime.UtcNow
                    };
                    await _categoryRepository.AddAsync(cat);
                }
                categoryId = cat.Id;
            }

            var post = new BlogPost
            {
                Id = Guid.NewGuid(),
                Title = dto.Title.Trim(),
                Slug = slug,
                Excerpt = dto.Excerpt?.Trim(),
                Content = dto.Content,
                CoverImageUrl = dto.CoverImageUrl?.Trim(),
                Status = status,
                AuthorId = authorId,
                CategoryId = categoryId,
                PublishedAt = publishedAt,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            // Tags resolution
            if (dto.TagNames != null && dto.TagNames.Count > 0)
            {
                foreach (var tagName in dto.TagNames.Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).Distinct())
                {
                    var tag = await _tagRepository.FristOrDefaultAsync(new BlogTagByNameSpecification(tagName));
                    if (tag == null)
                    {
                        tag = new BlogTag
                        {
                            Id = Guid.NewGuid(),
                            Name = tagName,
                            Slug = GenerateSlug(tagName)
                        };
                        await _tagRepository.AddAsync(tag);
                    }
                    post.PostTags.Add(new BlogPostTag
                    {
                        PostId = post.Id,
                        TagId = tag.Id,
                        Tag = tag
                    });
                }
            }

            await _blogPostRepository.AddAsync(post);
            await _unitOfWork.SaveChangesAsync();

            var loadedPost = await _blogPostRepository.GetByIdWithDetailsAsync(post.Id);
            return ApiResponse<BlogPostItemDto>.Ok(MapToDto(loadedPost ?? post), "Tạo bài viết thành công");
        }

        public async Task<ApiResponse<BlogPostItemDto>> UpdateBlogPostAsync(Guid id, UpdateBlogPostDto dto)
        {
            var post = await _blogPostRepository.GetByIdWithDetailsAsync(id);
            if (post == null)
            {
                return ApiResponse<BlogPostItemDto>.Fail("Không tìm thấy bài viết");
            }

            if (!string.IsNullOrWhiteSpace(dto.Title))
            {
                post.Title = dto.Title.Trim();
            }
            if (!string.IsNullOrWhiteSpace(dto.Slug))
            {
                post.Slug = GenerateSlug(dto.Slug);
            }
            if (dto.Excerpt != null)
            {
                post.Excerpt = dto.Excerpt.Trim();
            }
            if (!string.IsNullOrWhiteSpace(dto.Content))
            {
                post.Content = dto.Content;
            }
            if (dto.CoverImageUrl != null)
            {
                post.CoverImageUrl = dto.CoverImageUrl.Trim();
            }
            if (!string.IsNullOrWhiteSpace(dto.Status) && Enum.TryParse<BlogPostStatusEnum>(dto.Status, true, out var parsedStatus))
            {
                post.Status = parsedStatus;
            }
            if (dto.PublishedAt.HasValue)
            {
                post.PublishedAt = dto.PublishedAt.Value;
            }
            else if (post.Status == BlogPostStatusEnum.PUBLISHED && post.PublishedAt == null)
            {
                post.PublishedAt = DateTime.UtcNow;
            }

            if (!string.IsNullOrWhiteSpace(dto.CategoryName))
            {
                var catName = dto.CategoryName.Trim();
                var cat = await _categoryRepository.FristOrDefaultAsync(new BlogCategoryByNameSpecification(catName));
                if (cat == null)
                {
                    cat = new BlogCategory
                    {
                        Id = Guid.NewGuid(),
                        Name = catName,
                        Slug = GenerateSlug(catName),
                        CreatedAt = DateTime.UtcNow
                    };
                    await _categoryRepository.AddAsync(cat);
                }
                post.CategoryId = cat.Id;
                post.Category = cat;
            }

            if (dto.TagNames != null)
            {
                post.PostTags.Clear();
                foreach (var tagName in dto.TagNames.Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).Distinct())
                {
                    var tag = await _tagRepository.FristOrDefaultAsync(new BlogTagByNameSpecification(tagName));
                    if (tag == null)
                    {
                        tag = new BlogTag
                        {
                            Id = Guid.NewGuid(),
                            Name = tagName,
                            Slug = GenerateSlug(tagName)
                        };
                        await _tagRepository.AddAsync(tag);
                    }
                    post.PostTags.Add(new BlogPostTag
                    {
                        PostId = post.Id,
                        TagId = tag.Id,
                        Tag = tag
                    });
                }
            }

            post.UpdatedAt = DateTime.UtcNow;
            _blogPostRepository.Update(post);
            await _unitOfWork.SaveChangesAsync();

            var loadedPost = await _blogPostRepository.GetByIdWithDetailsAsync(post.Id);
            return ApiResponse<BlogPostItemDto>.Ok(MapToDto(loadedPost ?? post), "Cập nhật bài viết thành công");
        }

        public async Task<ApiResponse<bool>> DeleteBlogPostAsync(Guid id)
        {
            var post = await _blogPostRepository.GetByIdWithDetailsAsync(id);
            if (post == null)
            {
                return ApiResponse<bool>.Fail("Không tìm thấy bài viết");
            }

            _blogPostRepository.Delete(post);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "Xóa bài viết thành công");
        }

        private static BlogPostItemDto MapToDto(BlogPost p)
        {
            return new BlogPostItemDto
            {
                Id = p.Id,
                Title = p.Title,
                Slug = p.Slug,
                Excerpt = p.Excerpt,
                Content = p.Content,
                CoverImageUrl = p.CoverImageUrl,
                Status = p.Status.ToString(),
                PublishedAt = p.PublishedAt,
                CreatedAt = p.CreatedAt,
                UpdatedAt = p.UpdatedAt,
                Author = p.Author != null ? new BlogAuthorDto
                {
                    Id = p.Author.Id,
                    FullName = p.Author.FullName,
                    Email = p.Author.Email,
                    AvatarUrl = p.Author.AvatarUrl
                } : null,
                Category = p.Category != null ? new BlogCategoryDto
                {
                    Id = p.Category.Id,
                    Name = p.Category.Name,
                    Slug = p.Category.Slug
                } : null,
                Tags = p.PostTags.Where(pt => pt.Tag != null).Select(pt => new BlogTagDto
                {
                    Id = pt.Tag.Id,
                    Name = pt.Tag.Name,
                    Slug = pt.Tag.Slug
                }).ToList()
            };
        }

        private static string GenerateSlug(string text)
        {
            var slug = text.Trim().ToLowerInvariant();
            slug = Regex.Replace(slug, @"[^a-z0-9\s-àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]", "");
            slug = Regex.Replace(slug, @"\s+", "-").Trim('-');
            return string.IsNullOrWhiteSpace(slug) ? Guid.NewGuid().ToString("N")[..8] : slug;
        }
    }
}
