using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class CitizenCardVerificationRepository : BaseRepository<CitizenCardVerification>, ICitizenCardVerificationRepository
    {
        public CitizenCardVerificationRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<CitizenCardVerification>> GetPagedWithUserAsync(Specification<CitizenCardVerification>? spec, int page, int limit)
        {
            return WithUser()
                .ApplySpecification(spec)
                .OrderByDescending(c => c.SubmittedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        public Task<CitizenCardVerification?> GetFirstWithUserAsync(Specification<CitizenCardVerification> spec)
        {
            return WithUser()
                .ApplySpecification(spec)
                .FirstOrDefaultAsync();
        }

        private IQueryable<CitizenCardVerification> WithUser()
        {
            return _dbSet.AsNoTracking().Include(c => c.User);
        }
    }
}
