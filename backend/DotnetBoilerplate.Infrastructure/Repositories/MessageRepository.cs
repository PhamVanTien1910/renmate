using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications.Messages;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class MessageRepository : BaseRepository<Message>, IMessageRepository
    {
        private const string ReadStatus = "READ";

        public MessageRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public async Task<List<Message>> GetLatestPerConversationAsync(Guid userId)
        {
            var latest = await _dbSet.AsNoTracking()
                .Where(m => m.SenderId == userId || m.ReceiverId == userId)
                .GroupBy(m => m.SenderId == userId ? m.ReceiverId : m.SenderId)
                .Select(g => g.OrderByDescending(m => m.CreatedAt).First())
                .ToListAsync();

            return latest.OrderByDescending(m => m.CreatedAt).ToList();
        }

        public Task<Dictionary<Guid, int>> CountUnreadBySenderAsync(Guid receiverId)
        {
            return _dbSet.AsNoTracking()
                .Where(m => m.ReceiverId == receiverId && m.Status != ReadStatus)
                .GroupBy(m => m.SenderId)
                .Select(g => new { SenderId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.SenderId, x => x.Count);
        }

        public Task<int> MarkAsReadAsync(Guid senderId, Guid receiverId)
        {
            return _dbSet
                .ApplySpecification(new MessageUnreadFromSenderSpecification(senderId, receiverId))
                .ExecuteUpdateAsync(s => s.SetProperty(m => m.Status, ReadStatus));
        }
    }
}
