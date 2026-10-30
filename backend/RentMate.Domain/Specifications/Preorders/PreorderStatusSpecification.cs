using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Preorders
{
    public class PreorderStatusSpecification : Specification<Preorder>
    {
        private readonly PreorderStatusEnum _status;

        public PreorderStatusSpecification(PreorderStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return preorder => preorder.Status == _status;
        }
    }
}
