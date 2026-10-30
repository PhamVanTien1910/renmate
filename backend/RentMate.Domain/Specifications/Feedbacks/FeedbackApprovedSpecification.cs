using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Feedbacks
{
    public class FeedbackApprovedSpecification : Specification<Feedback>
    {
        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.Status == ReviewStatusEnum.APPROVED;
        }
    }
}
