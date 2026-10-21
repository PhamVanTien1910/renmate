using System;

namespace DotnetBoilerplate.Application.Dtos
{
    public class LocationDto
    {
        public Guid Id { get; set; }
        public string Address { get; set; } = null!;
        public string? District { get; set; }
        public string? City { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public DateTime? CreatedAt { get; set; }
    }

    public class CreateLocationDto
    {
        public string Address { get; set; } = null!;
        public string? District { get; set; }
        public string? City { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
    }

    public class UpdateLocationDto
    {
        public string? Address { get; set; }
        public string? District { get; set; }
        public string? City { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
    }
}
