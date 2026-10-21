using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Messages
{
    /// <summary>Messages exchanged between two users, in either direction.</summary>
    public class MessageBetweenUsersSpecification : Specification<Message>
    {
        private readonly Guid _userA;
        private readonly Guid _userB;

        public MessageBetweenUsersSpecification(Guid userA, Guid userB)
        {
            _userA = userA;
            _userB = userB;
        }

        public override Expression<Func<Message, bool>> ToExpression()
        {
            return message => (message.SenderId == _userA && message.ReceiverId == _userB)
                          || (message.SenderId == _userB && message.ReceiverId == _userA);
        }
    }
}
