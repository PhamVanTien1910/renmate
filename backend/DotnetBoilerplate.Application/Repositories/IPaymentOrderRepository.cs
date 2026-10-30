using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IPaymentOrderRepository : IBaseRepository<PaymentOrder>
    {
        // Newest first, with buyer loaded.
        Task<PaginatedResult<PaymentOrder>> GetPagedWithUserAsync(Specification<PaymentOrder>? spec, int page, int limit);

        // With buyer loaded, newest first, capped at take.
        Task<List<PaymentOrder>> ListWithUserAsync(Specification<PaymentOrder>? spec, int take);

        // Count and amount sum grouped by purpose and status (Type = PaymentPurposeEnum name).
        Task<List<FinanceAggregateRow>> GetAggregatesAsync(Specification<PaymentOrder>? spec = null);
    }
}
