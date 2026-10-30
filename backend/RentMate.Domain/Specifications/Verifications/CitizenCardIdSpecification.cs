using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Verifications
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
