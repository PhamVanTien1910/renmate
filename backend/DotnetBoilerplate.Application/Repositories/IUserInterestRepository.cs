using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserInterestRepository : IBaseRepository<UserInterest>
    {
        Task<List<string>> GetInterestNamesAsync(Guid userId);
    }
}
