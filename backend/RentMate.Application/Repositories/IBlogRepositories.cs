using System;
using System.Threading.Tasks;
using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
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
