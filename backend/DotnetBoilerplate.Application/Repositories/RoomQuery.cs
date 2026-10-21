using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Application.Repositories
{
    /// <summary>Filter for public room search; built by the service from the request DTO.</summary>
    public class RoomQuery
    {
        public RoomTypeEnum? RoomType { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public string? District { get; set; }
        public string? City { get; set; }
        public string? Search { get; set; }
        public string? Sort { get; set; }
    }
}
