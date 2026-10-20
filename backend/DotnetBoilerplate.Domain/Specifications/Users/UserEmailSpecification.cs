using DotnetBoilerplate.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Text;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Domain.Specifications.Users
{
    public class UserEmailSpecification : Specification<User>
    {
        private readonly string _email;

        public UserEmailSpecification(string email)
        {
            _email = email;
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
           return user => user.Email.ToLower() == _email.ToLower();
        }
    }
}
