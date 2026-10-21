using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class ModeratorLogRepository : BaseRepository<ModeratorLog>, IModeratorLogRepository
    {
        public ModeratorLogRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
