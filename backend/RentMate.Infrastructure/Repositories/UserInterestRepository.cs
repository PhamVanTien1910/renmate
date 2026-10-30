using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Specifications.Lifestyles;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
{
    public class UserInterestRepository : BaseRepository<UserInterest>, IUserInterestRepository
    {
        public UserInterestRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<string>> GetInterestNamesAsync(Guid userId)
        {
            return _dbSet
                .AsNoTracking()
                .ApplySpecification(new UserInterestByUserSpecification(userId))
                .Select(ui => ui.Interest.Name)
                .ToListAsync();
        }
    }
}
