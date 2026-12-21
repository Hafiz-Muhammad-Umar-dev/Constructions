import { Controller, Get } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { Public } from '../../common/decorators/public.decorator';

@Public()
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('locations')
  locations() {
    return this.catalogService.locations();
  }

  @Get('specialties')
  specialties() {
    return this.catalogService.specialties();
  }

  @Get('project-categories')
  projectCategories() {
    return this.catalogService.projectCategories();
  }
}
