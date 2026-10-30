using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class InterestRepository : BaseRepository<Interest>, IInterestRepository
    {
        public InterestRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
