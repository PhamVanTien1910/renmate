using RentMate.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading.Tasks;

namespace RentMate.Domain.Entities
{
    public class PaymentMethod : IntergerIdTrackable
    {
        public string Name { get; set; }
    }
}
