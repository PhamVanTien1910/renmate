using System;

namespace DotnetBoilerplate.Application.Dtos
{
    public class AmenityDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public string? Icon { get; set; }
    }

    public class CreateAmenityDto
    {
        public string Name { get; set; } = null!;
    }

    public class UpdateAmenityDto
    {
        public string Name { get; set; } = null!;
    }
}
