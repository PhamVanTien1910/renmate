using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoomRentalPeriodRepository : IBaseRepository<RoomRentalPeriod>
    {
        Task<List<RoomRentalPeriod>> GetActiveByUserWithRoomAsync(Guid userId);
        Task<List<RoomRentalPeriod>> GetByUserWithRoomDetailsAsync(Guid userId);
        Task<RoomRentalPeriod?> GetWithLandlordAsync(Guid rentalPeriodId);
        Task<RoomRentalPeriod?> GetLatestByUserAsync(Guid userId, Guid? roomId = null);
        Task<bool> ExistsForPreorderAsync(Guid preorderId);
    }
}
