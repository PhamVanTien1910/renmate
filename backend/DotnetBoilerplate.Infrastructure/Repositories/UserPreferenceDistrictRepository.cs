using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class UserPreferenceDistrictRepository : BaseRepository<UserPreferenceDistrict>, IUserPreferenceDistrictRepository
    {
        public UserPreferenceDistrictRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
