using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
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
