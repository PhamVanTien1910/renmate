using System;
using System.Threading.Tasks;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IBlogPostRepository : IBaseRepository<BlogPost>
    {
        Task<PaginatedResult<BlogPost>> GetPagedWithDetailsAsync(Specification<BlogPost>? spec, int page, int limit);
        Task<BlogPost?> GetBySlugWithDetailsAsync(string slug);
        Task<BlogPost?> GetByIdWithDetailsAsync(Guid id);
    }

    public interface IBlogCategoryRepository : IBaseRepository<BlogCategory>
    {
    }

    public interface IBlogTagRepository : IBaseRepository<BlogTag>
    {
    }
}
