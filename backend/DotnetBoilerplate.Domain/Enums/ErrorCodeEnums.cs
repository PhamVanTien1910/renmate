using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Domain.Enums
{
    public enum ErrorCodeEnums
    {
        InvalidRequest = 101,
        IncorrectEmailOrPassword = 102,
        ServerError = 103,
        InvalidSyntax = 104,
        ExistedEmail = 108,
        EmailAlreadyExists = 108,
        NotAuthorized = 113,
        AccountBanned = 114,
        NotFound = 115,
        NotLogedIn = 116,
        InvalidInput = 117,
        InvalidPassword = 118,
    }
}
