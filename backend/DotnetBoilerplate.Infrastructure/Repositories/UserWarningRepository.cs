using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class UserWarningRepository : BaseRepository<UserWarning>, IUserWarningRepository
    {
        public UserWarningRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
