using RentMate.Application.Dtos;
using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IPreorderRepository : IBaseRepository<Preorder>
    {
        // Newest first, with room and rental loaded.
        Task<PaginatedResult<Preorder>> GetPagedWithRoomAsync(Specification<Preorder> spec, int page, int limit);

        // Count and deposit sum of matching preorders.
        Task<CountAmountDto> GetDepositTotalsAsync(Specification<Preorder>? spec = null);
    }
}
