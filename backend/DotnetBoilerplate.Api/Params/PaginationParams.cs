using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Params
{
    public class PaginationParams
    {
        [FromQuery(Name = "page_size")]
        public string PageSize { get; set; } = "10";
        [FromQuery(Name = "limit")]
        public string? Limit { get; set; }
        [FromQuery(Name = "page")]
        public string Page { get; set; } = "1";

        public int GetPage() => int.TryParse(Page, out var p) ? Math.Max(1, p) : 1;
        public int GetLimit() => int.TryParse(!string.IsNullOrWhiteSpace(Limit) ? Limit : PageSize, out var l) ? Math.Clamp(l, 1, 100) : 10;
    }
}
