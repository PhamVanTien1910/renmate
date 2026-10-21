using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserInterestRepository : IBaseRepository<UserInterest>
    {
        Task<List<string>> GetInterestNamesAsync(Guid userId);
        Task<List<UserInterest>> GetByUserIdAsync(Guid userId);
    }
}
