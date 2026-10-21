using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface ILifestyleProfileRepository : IBaseRepository<LifestyleProfile>
    {
        Task<LifestyleProfile?> GetByUserIdAsync(Guid userId);
    }
}
