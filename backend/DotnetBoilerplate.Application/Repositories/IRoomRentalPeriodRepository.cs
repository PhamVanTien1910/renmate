using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoomRentalPeriodRepository : IBaseRepository<RoomRentalPeriod>
    {
        // Latest start date first, with room, images, rental, location and owner loaded.
        Task<List<RoomRentalPeriod>> GetWithRoomDetailsAsync(Specification<RoomRentalPeriod> spec);
    }
}
