using RentMate.Application.Dtos;
using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IPlatformLedgerEntryRepository : IBaseRepository<PlatformLedgerEntry>
    {
        Task<CountAmountDto> GetTotalsAsync(Specification<PlatformLedgerEntry>? spec = null);
    }
}
