using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Verifications
{
    public class CitizenCardStatusSpecification : Specification<CitizenCardVerification>
    {
        private readonly CitizenCardStatusEnum _status;
        public CitizenCardStatusSpecification(CitizenCardStatusEnum status)
        {
            _status = status;
        }
        public override Expression<Func<CitizenCardVerification, bool>> ToExpression()
        {
            return c => c.Status == _status;
        }
    }
}
