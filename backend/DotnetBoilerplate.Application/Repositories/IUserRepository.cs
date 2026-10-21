using DotnetBoilerplate.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserRepository : IBaseRepository<User>
    {
        Task<List<User>> GetActiveTenantsWithLifestyleAsync(Guid excludeUserId, int take);
        Task<User?> GetWithProfileAsync(Guid userId);
        /// <summary>First user with lifestyle & preference loaded, optionally excluding one user.</summary>
        Task<User?> GetFirstWithProfileAsync(Guid? excludeUserId = null);
        Task<User?> GetFirstOtherThanAsync(Guid userId);
    }
}
