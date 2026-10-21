using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rentals
{
    /// <summary>Matches title or address.</summary>
    public class RentalKeywordSpecification : Specification<Rental>
    {
        private readonly string _keyword;

        public RentalKeywordSpecification(string keyword)
        {
            _keyword = keyword.ToLower();
        }

        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => rental.Title.ToLower().Contains(_keyword) || rental.Location.Address.ToLower().Contains(_keyword);
        }
    }
}
