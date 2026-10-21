using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Messages
{
    /// <summary>Messages from a sender to a receiver that the receiver has not read yet.</summary>
    public class MessageUnreadFromSenderSpecification : Specification<Message>
    {
        private readonly Guid _senderId;
        private readonly Guid _receiverId;

        public MessageUnreadFromSenderSpecification(Guid senderId, Guid receiverId)
        {
            _senderId = senderId;
            _receiverId = receiverId;
        }

        public override Expression<Func<Message, bool>> ToExpression()
        {
            return message => message.SenderId == _senderId && message.ReceiverId == _receiverId && message.Status != "READ";
        }
    }
}
