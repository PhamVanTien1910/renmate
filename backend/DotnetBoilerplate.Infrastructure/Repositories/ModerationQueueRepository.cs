using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class ModerationQueueRepository : BaseRepository<ModerationQueue>, IModerationQueueRepository
    {
        public ModerationQueueRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
