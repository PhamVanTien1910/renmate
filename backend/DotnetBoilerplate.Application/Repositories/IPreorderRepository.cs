using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IPreorderRepository : IBaseRepository<Preorder>
    {
        // Newest first, with room and rental loaded.
        Task<PaginatedResult<Preorder>> GetPagedWithRoomAsync(Specification<Preorder> spec, int page, int limit);

        // Count and deposit sum of matching preorders.
        Task<CountAmountDto> GetDepositTotalsAsync(Specification<Preorder>? spec = null);
    }
}
