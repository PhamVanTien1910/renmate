using System.Collections.Generic;

namespace DotnetBoilerplate.Application.Dtos
{
    public class TranslateRequestDto
    {
        public List<string> Texts { get; set; } = new();
        public string From { get; set; } = "vi";
        public string To { get; set; } = "en";
    }

    public class TranslateResultDto
    {
        public List<string> Translations { get; set; } = new();
    }
}
