using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class UserPreferenceDistrictRepository : BaseRepository<UserPreferenceDistrict>, IUserPreferenceDistrictRepository
    {
        public UserPreferenceDistrictRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
