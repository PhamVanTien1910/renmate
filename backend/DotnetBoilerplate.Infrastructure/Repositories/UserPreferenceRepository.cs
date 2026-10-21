using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class UserPreferenceRepository : BaseRepository<UserPreference>, IUserPreferenceRepository
    {
        public UserPreferenceRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
