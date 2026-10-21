using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class UserRoomInteractionRepository : BaseRepository<UserRoomInteraction>, IUserRoomInteractionRepository
    {
        public UserRoomInteractionRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
