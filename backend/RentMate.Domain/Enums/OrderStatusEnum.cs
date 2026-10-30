using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RentMate.Domain.Enums
{
    public enum OrderStatusEnum
    {
        WaitingForPayment = 0,
        Success = 1,
        Failure = 2,
    }
}
