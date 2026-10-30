using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Lifestyles
{
    public class LifestyleProfileByUserSpecification : Specification<LifestyleProfile>
    {
        private readonly Guid _userId;

        public LifestyleProfileByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<LifestyleProfile, bool>> ToExpression()
        {
            return profile => profile.UserId == _userId;
        }
    }
}
