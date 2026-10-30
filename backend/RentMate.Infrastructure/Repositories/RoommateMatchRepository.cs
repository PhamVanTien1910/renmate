using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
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
