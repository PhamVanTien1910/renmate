using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Feedbacks
{
    /// <summary>Approved feedback, plus the viewer's own feedback in any status.</summary>
    public class FeedbackVisibleToUserSpecification : Specification<Feedback>
    {
        private readonly Guid _viewerId;

        public FeedbackVisibleToUserSpecification(Guid viewerId)
        {
            _viewerId = viewerId;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.Status == ReviewStatusEnum.APPROVED || feedback.UserId == _viewerId;
        }
    }
}
