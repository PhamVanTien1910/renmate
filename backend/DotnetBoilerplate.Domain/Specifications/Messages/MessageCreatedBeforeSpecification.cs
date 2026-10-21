using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Messages
{
    /// <summary>Messages created strictly before a cursor timestamp.</summary>
    public class MessageCreatedBeforeSpecification : Specification<Message>
    {
        private readonly DateTime _before;

        public MessageCreatedBeforeSpecification(DateTime before)
        {
            _before = before;
        }

        public override Expression<Func<Message, bool>> ToExpression()
        {
            return message => message.CreatedAt < _before;
        }
    }
}
