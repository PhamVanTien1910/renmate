using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Verifications
{
    /// <summary>Matches the card number or the owner name / email / phone.</summary>
    public class CitizenCardKeywordSpecification : Specification<CitizenCardVerification>
    {
        private readonly string _keyword;
        public CitizenCardKeywordSpecification(string keyword)
        {
            _keyword = keyword.Trim().ToLower();
        }
        public override Expression<Func<CitizenCardVerification, bool>> ToExpression()
        {
            return c => c.CitizenCardNumber.ToLower().Contains(_keyword)
                     || c.User.FullName.ToLower().Contains(_keyword)
                     || c.User.Email.ToLower().Contains(_keyword)
                     || (c.User.Phone != null && c.User.Phone.Contains(_keyword));
        }
    }
}
