using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IPreorderRepository : IBaseRepository<Preorder>
    {
        /// <summary>Newest first, with room and rental loaded.</summary>
        Task<PaginatedResult<Preorder>> GetPagedWithRoomAsync(Specification<Preorder> spec, int page, int limit);

        /// <summary>Count and deposit sum of matching preorders.</summary>
        Task<CountAmountDto> GetDepositTotalsAsync(Specification<Preorder>? spec = null);
    }
}
