using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class UserRoomInteractionRepository : BaseRepository<UserRoomInteraction>, IUserRoomInteractionRepository
    {
        public UserRoomInteractionRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
