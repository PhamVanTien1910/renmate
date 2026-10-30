using AutoMapper;
using RentMate.Application.Dtos;
using RentMate.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RentMate.Application.Mapper
{
    public class OrderMapperProfile : Profile
    {
        public OrderMapperProfile() 
        {
            CreateMap<Order, PaymentRequest>().ReverseMap();
        }
    }
}
