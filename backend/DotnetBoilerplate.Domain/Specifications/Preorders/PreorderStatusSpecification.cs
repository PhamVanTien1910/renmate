using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Preorders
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
