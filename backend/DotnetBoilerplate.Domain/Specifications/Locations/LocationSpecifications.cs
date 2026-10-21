using System;
using System.Linq.Expressions;
using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Domain.Specifications.Locations
{
    public class LocationIdSpecification : Specification<Location>
    {
        private readonly Guid _id;

        public LocationIdSpecification(Guid id)
        {
            _id = id;
        }

        public override Expression<Func<Location, bool>> ToExpression()
        {
            return loc => loc.Id == _id;
        }
    }

    public class LocationByCitySpecification : Specification<Location>
    {
        private readonly string _city;

        public LocationByCitySpecification(string city)
        {
            _city = city.Trim().ToLower();
        }

        public override Expression<Func<Location, bool>> ToExpression()
        {
            return loc => loc.City.ToLower().Contains(_city);
        }
    }
}
