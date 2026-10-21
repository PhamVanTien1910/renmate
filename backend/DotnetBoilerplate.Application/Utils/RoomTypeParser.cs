using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Infrastructure.Services.Common
{
    public static class RoomTypeParser
    {
        // Accepts frontend aliases ("single") as well as enum names
        public static bool TryParse(string? value, out RoomTypeEnum roomType)
        {
            roomType = default;
            if (string.IsNullOrWhiteSpace(value)) return false;

            switch (value.Trim().ToUpperInvariant())
            {
                case "SINGLE":
                case "PRIVATE":
                    roomType = RoomTypeEnum.PRIVATE;
                    return true;
                case "SHARED":
                    roomType = RoomTypeEnum.SHARED;
                    return true;
                case "STUDIO":
                    roomType = RoomTypeEnum.STUDIO;
                    return true;
                case "APARTMENT":
                    roomType = RoomTypeEnum.APARTMENT;
                    return true;
                default:
                    return Enum.TryParse(value, true, out roomType);
            }
        }
    }
}
