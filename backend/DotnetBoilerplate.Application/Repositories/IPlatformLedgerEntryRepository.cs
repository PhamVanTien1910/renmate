using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IPlatformLedgerEntryRepository : IBaseRepository<PlatformLedgerEntry>
    {
        Task<CountAmountDto> GetTotalsAsync(Specification<PlatformLedgerEntry>? spec = null);
    }
}
