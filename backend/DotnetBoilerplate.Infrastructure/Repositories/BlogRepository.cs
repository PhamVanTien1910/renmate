using System;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class BlogPostRepository : BaseRepository<BlogPost>, IBlogPostRepository
    {
        public BlogPostRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<BlogPost>> GetPagedWithDetailsAsync(Specification<BlogPost>? spec, int page, int limit)
        {
            var query = _dbSet
                .AsNoTracking()
                .Include(p => p.Author)
                .Include(p => p.Category)
                .Include(p => p.PostTags)
                    .ThenInclude(pt => pt.Tag)
                .AsQueryable();

            if (spec != null)
            {
                query = query.ApplySpecification(spec);
            }

            return query
                .OrderByDescending(p => p.PublishedAt ?? p.CreatedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        public Task<BlogPost?> GetBySlugWithDetailsAsync(string slug)
        {
            var lowerSlug = slug.Trim().ToLowerInvariant();
            var isGuid = Guid.TryParse(slug, out var guid);

            return _dbSet
                .AsNoTracking()
                .Include(p => p.Author)
                .Include(p => p.Category)
                .Include(p => p.PostTags)
                    .ThenInclude(pt => pt.Tag)
                .FirstOrDefaultAsync(p => p.Slug.ToLower() == lowerSlug || (isGuid && p.Id == guid));
        }

        public Task<BlogPost?> GetByIdWithDetailsAsync(Guid id)
        {
            return _dbSet
                .Include(p => p.Author)
                .Include(p => p.Category)
                .Include(p => p.PostTags)
                    .ThenInclude(pt => pt.Tag)
                .FirstOrDefaultAsync(p => p.Id == id);
        }
    }

    public class BlogCategoryRepository : BaseRepository<BlogCategory>, IBlogCategoryRepository
    {
        public BlogCategoryRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }

    public class BlogTagRepository : BaseRepository<BlogTag>, IBlogTagRepository
    {
        public BlogTagRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
