using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class UserVipPurchaseRepository : BaseRepository<UserVipPurchase>, IUserVipPurchaseRepository
    {
        public UserVipPurchaseRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<UserVipPurchase>> ListWithPackageAsync(Specification<UserVipPurchase> spec, int take)
        {
            return _dbSet.AsNoTracking()
                .Include(p => p.Package)
                .ApplySpecification(spec)
                .OrderByDescending(p => p.CreatedAt)
                .Take(take)
                .ToListAsync();
        }
    }
}
