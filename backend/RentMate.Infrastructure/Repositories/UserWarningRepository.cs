using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class UserWarningRepository : BaseRepository<UserWarning>, IUserWarningRepository
    {
        public UserWarningRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
