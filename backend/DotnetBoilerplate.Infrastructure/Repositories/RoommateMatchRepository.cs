using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class RoommateMatchRepository : BaseRepository<RoommateMatch>, IRoommateMatchRepository
    {
        public RoommateMatchRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<RoommateMatch>> GetWithUsersAsync(Specification<RoommateMatch> spec)
        {
            return _dbSet
                .AsNoTracking()
                .Include(m => m.Requester)
                .Include(m => m.Target)
                .ApplySpecification(spec)
                .OrderByDescending(m => m.CreatedAt)
                .ToListAsync();
        }
    }
}
