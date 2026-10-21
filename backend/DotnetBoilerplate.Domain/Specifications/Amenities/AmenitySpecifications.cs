using System;
using System.Linq.Expressions;
using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Domain.Specifications.Amenities
{
    public class AmenityIdSpecification : Specification<Amenity>
    {
        private readonly Guid _id;

        public AmenityIdSpecification(Guid id)
        {
            _id = id;
        }

        public override Expression<Func<Amenity, bool>> ToExpression()
        {
            return a => a.Id == _id;
        }
    }

    public class AmenityByNameSpecification : Specification<Amenity>
    {
        private readonly string _name;

        public AmenityByNameSpecification(string name)
        {
            _name = name.Trim().ToLower();
        }

        public override Expression<Func<Amenity, bool>> ToExpression()
        {
            return a => a.Name.ToLower() == _name;
        }
    }
}
