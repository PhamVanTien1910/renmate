using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IPreorderRepository : IBaseRepository<Preorder>
    {
        Task<Preorder?> GetLatestAsync();
        Task<PaginatedResult<Preorder>> GetByUserAsync(Guid userId, PreorderStatusEnum? status, PreorderPaymentEnum? paymentStatus, int page, int limit);
    }
}
