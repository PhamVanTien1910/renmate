using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IWalletTransactionRepository : IBaseRepository<WalletTransaction>
    {
        Task<PaginatedResult<WalletTransaction>> GetByWalletAsync(Guid walletId, TransactionTypeEnum? type, int page, int limit);
    }
}
