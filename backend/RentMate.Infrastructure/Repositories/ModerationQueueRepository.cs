using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class ModerationQueueRepository : BaseRepository<ModerationQueue>, IModerationQueueRepository
    {
        public ModerationQueueRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
