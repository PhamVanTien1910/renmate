using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IPaymentOrderRepository : IBaseRepository<PaymentOrder>
    {
        /// <summary>Newest first, with buyer loaded.</summary>
        Task<PaginatedResult<PaymentOrder>> GetPagedWithUserAsync(Specification<PaymentOrder>? spec, int page, int limit);

        /// <summary>With buyer loaded, newest first, capped at <paramref name="take"/>.</summary>
        Task<List<PaymentOrder>> ListWithUserAsync(Specification<PaymentOrder>? spec, int take);

        /// <summary>Count and amount sum grouped by purpose and status (Type = PaymentPurposeEnum name).</summary>
        Task<List<FinanceAggregateRow>> GetAggregatesAsync(Specification<PaymentOrder>? spec = null);
    }
}
