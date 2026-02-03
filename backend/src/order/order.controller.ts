import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  create(@Body() createOrderDto: CreateOrderDto) {
    return this.orderService.create(createOrderDto);
  }

  // --- ESTE ES EL ENDPOINT QUE FALTA ---
  @Get()
  findAll(@Query('companyId') companyId: string) {
    return this.orderService.findAll(companyId);
  }
}