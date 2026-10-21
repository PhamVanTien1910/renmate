using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Feedbacks
{
    public class FeedbackApprovedSpecification : Specification<Feedback>
    {
        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.Status == ReviewStatusEnum.APPROVED;
        }
    }
}
