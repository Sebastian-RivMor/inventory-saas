
import { Controller, Get, Body, Patch, Param, UseGuards } from '@nestjs/common';
import { CompanyService } from './company.service';
import { UpdateCompanyDto } from './dto/update-company.dto';
// Assuming you have AuthGuard. If not, we'll skip for now or verify path.
// import { AuthGuard } from '@nestjs/passport'; 

@Controller('company')
export class CompanyController {
    constructor(private readonly companyService: CompanyService) { }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.companyService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() updateCompanyDto: UpdateCompanyDto) {
        return this.companyService.update(id, updateCompanyDto);
    }
}
