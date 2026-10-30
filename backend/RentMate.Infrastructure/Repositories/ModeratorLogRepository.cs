using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class ModeratorLogRepository : BaseRepository<ModeratorLog>, IModeratorLogRepository
    {
        public ModeratorLogRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
