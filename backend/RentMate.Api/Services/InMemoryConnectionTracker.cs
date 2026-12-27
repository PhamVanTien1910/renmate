using System.Collections.Concurrent;
using RentMate.Application.Services.Messages;

namespace RentMate.Api.Services
{
    public class InMemoryConnectionTracker : IConnectionTracker
    {
        private readonly ConcurrentDictionary<Guid, HashSet<string>> _connections = new();

        public bool UserConnected(Guid userId, string connectionId)
        {
            var set = _connections.GetOrAdd(userId, _ => new HashSet<string>());
            lock (set)
            {
                var wasEmpty = set.Count == 0;
                set.Add(connectionId);
                return wasEmpty;
            }
        }

        public bool UserDisconnected(Guid userId, string connectionId)
        {
            if (!_connections.TryGetValue(userId, out var set))
            {
                return false;
            }

            lock (set)
            {
                set.Remove(connectionId);
                if (set.Count > 0)
                {
                    return false;
                }

                _connections.TryRemove(new KeyValuePair<Guid, HashSet<string>>(userId, set));
                return true;
            }
        }

        public bool IsOnline(Guid userId)
        {
            if (!_connections.TryGetValue(userId, out var set))
            {
                return false;
            }

            lock (set)
            {
                return set.Count > 0;
            }
        }

        public IReadOnlyCollection<Guid> GetOnlineUsers()
        {
            return _connections.Keys.ToList();
        }
    }
}
