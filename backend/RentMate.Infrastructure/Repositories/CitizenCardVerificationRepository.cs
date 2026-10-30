using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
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
