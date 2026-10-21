using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IInterestRepository : IBaseRepository<Interest>
    {
        Task<Interest?> GetByNameAsync(string name);
    }
}
