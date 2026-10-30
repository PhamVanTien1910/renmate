using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class UserPreferenceRepository : BaseRepository<UserPreference>, IUserPreferenceRepository
    {
        public UserPreferenceRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
