using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications.Lifestyles;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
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
