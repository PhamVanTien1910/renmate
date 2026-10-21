using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Verifications
{
    public class CitizenCardIdSpecification : Specification<CitizenCardVerification>
    {
        private readonly Guid _id;
        public CitizenCardIdSpecification(Guid id)
        {
            _id = id;
        }
        public override Expression<Func<CitizenCardVerification, bool>> ToExpression()
        {
            return c => c.Id == _id;
        }
    }
}
