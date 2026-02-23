import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { BusinessPartnerService } from './business-partner.service';
import { CreateBusinessPartnerDto } from './dto/create-business-partner.dto';

@Controller('business-partners')
export class BusinessPartnerController {
  constructor(private readonly businessPartnerService: BusinessPartnerService) { }

  @Post()
  create(@Body() createBusinessPartnerDto: CreateBusinessPartnerDto) {
    return this.businessPartnerService.create(createBusinessPartnerDto);
  }

  @Get()
  findAll(@Query('companyId') companyId: string) {
    return this.businessPartnerService.findAll(companyId);
  }
}