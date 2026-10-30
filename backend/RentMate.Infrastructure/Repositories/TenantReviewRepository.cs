using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
{
    public class TenantReviewRepository : BaseRepository<TenantReview>, ITenantReviewRepository
    {
        public TenantReviewRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<TenantReview>> GetWithRelationsAsync(Specification<TenantReview> spec)
        {
            return WithRelations()
                .ApplySpecification(spec)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();
        }

        public Task<TenantReview?> GetFirstWithRelationsAsync(Specification<TenantReview> spec)
        {
            return WithRelations()
                .ApplySpecification(spec)
                .OrderByDescending(r => r.CreatedAt)
                .FirstOrDefaultAsync();
        }

        public Task<PaginatedResult<TenantReview>> GetPagedWithRelationsAsync(Specification<TenantReview> spec, int page, int limit)
        {
            return WithRelations()
                .ApplySpecification(spec)
                .OrderBy(r => r.CreatedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        private IQueryable<TenantReview> WithRelations()
        {
            return _dbSet.AsNoTracking()
                .Include(r => r.Reviewer)
                .Include(r => r.Reviewee)
                .Include(r => r.RentalPeriod).ThenInclude(p => p.Room);
        }
    }
}
