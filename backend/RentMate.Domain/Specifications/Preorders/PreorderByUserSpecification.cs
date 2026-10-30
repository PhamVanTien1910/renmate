using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Preorders
{
    public class PreorderByUserSpecification : Specification<Preorder>
    {
        private readonly Guid _userId;

        public PreorderByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return preorder => preorder.UserId == _userId;
        }
    }
}
