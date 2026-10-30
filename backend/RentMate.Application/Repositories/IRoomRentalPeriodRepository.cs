using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IRoomRentalPeriodRepository : IBaseRepository<RoomRentalPeriod>
    {
        // Latest start date first, with room, images, rental, location and owner loaded.
        Task<List<RoomRentalPeriod>> GetWithRoomDetailsAsync(Specification<RoomRentalPeriod> spec);
    }
}
