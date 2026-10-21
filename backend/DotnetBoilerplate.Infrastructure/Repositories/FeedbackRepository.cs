using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class FeedbackRepository : BaseRepository<Feedback>, IFeedbackRepository
    {
        public FeedbackRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<Feedback?> GetFirstWithUserAsync(Specification<Feedback>? spec = null)
        {
            return WithUser()
                .ApplySpecification(spec)
                .OrderByDescending(f => f.CreatedAt)
                .FirstOrDefaultAsync();
        }

        public Task<PaginatedResult<Feedback>> GetPagedWithUserAsync(Specification<Feedback> spec, int page, int limit)
        {
            return WithUser()
                .ApplySpecification(spec)
                .OrderByDescending(f => f.CreatedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        private IQueryable<Feedback> WithUser()
        {
            return _dbSet.AsNoTracking().Include(f => f.User);
        }
    }
}
