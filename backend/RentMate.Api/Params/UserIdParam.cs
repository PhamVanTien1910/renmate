using Microsoft.AspNetCore.Mvc;

namespace RentMate.Api.Params
{
    public class UserIdParam
    {
        [FromRoute(Name = "id")]
        public string Id { get; set; } = null!;
    }
}
