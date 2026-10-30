using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Verifications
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
