using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface INotificationRepository : IBaseRepository<Notification>
    {
        Task<PaginatedResult<Notification>> GetByUserAsync(Guid userId, int page, int limit);
        Task<int> CountByStatusAsync(Guid userId, string status);
        Task<List<Notification>> GetByStatusAsync(Guid userId, string status);
    }
}
