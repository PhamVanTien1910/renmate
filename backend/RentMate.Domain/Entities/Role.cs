using RentMate.Domain.Common;

namespace RentMate.Domain.Entities
{
    public class Role : IntergerIdTrackable
    {
        public string Name { get; set; } = null!;
    }
}
