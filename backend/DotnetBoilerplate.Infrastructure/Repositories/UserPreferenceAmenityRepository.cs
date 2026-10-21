using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class UserPreferenceAmenityRepository : BaseRepository<UserPreferenceAmenity>, IUserPreferenceAmenityRepository
    {
        public UserPreferenceAmenityRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<UserPreferenceAmenity>> GetWithAmenityAsync(Specification<UserPreferenceAmenity> spec)
        {
            return _dbSet
                .AsNoTracking()
                .Include(a => a.Amenity)
                .ApplySpecification(spec)
                .ToListAsync();
        }
    }
}
