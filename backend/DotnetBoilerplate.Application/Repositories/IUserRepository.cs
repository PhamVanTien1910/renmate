using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserRepository : IBaseRepository<User>
    {
        Task<List<User>> GetWithLifestyleAsync(Specification<User> spec, int take);
        /// <summary>First matching user with lifestyle & preference loaded.</summary>
        Task<User?> GetFirstWithProfileAsync(Specification<User>? spec = null);
        /// <summary>User with wallet, rentals (+rooms), lifestyle, preference (+districts) and preorders loaded — admin detail view.</summary>
        Task<User?> GetAdminDetailAsync(Guid userId);
    }
}
