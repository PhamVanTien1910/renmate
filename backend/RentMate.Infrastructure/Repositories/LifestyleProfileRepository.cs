using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class LifestyleProfileRepository : BaseRepository<LifestyleProfile>, ILifestyleProfileRepository
    {
        public LifestyleProfileRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
