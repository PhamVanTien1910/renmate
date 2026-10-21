using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    /// <summary>Room offers every one of the given amenities (by name).</summary>
    public class RoomHasAmenitiesSpecification : Specification<Room>
    {
        private readonly List<string> _amenityNames;

        public RoomHasAmenitiesSpecification(List<string> amenityNames)
        {
            _amenityNames = amenityNames;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Amenities.Count(ra => _amenityNames.Contains(ra.Amenity.Name)) >= _amenityNames.Count;
        }
    }
}
