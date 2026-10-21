using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Feedbacks
{
    public class FeedbackByUserSpecification : Specification<Feedback>
    {
        private readonly Guid _userId;

        public FeedbackByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.UserId == _userId;
        }
    }
}
