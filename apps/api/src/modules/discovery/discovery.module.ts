import { Module } from '@nestjs/common';
import { ProvidersModule } from '../providers/providers.module';
import { CatalogService } from './catalog.service';
import { DiscoveryController } from './discovery.controller';
import { SavedBuildersController } from './saved-builders.controller';
import { SavedBuildersService } from './saved-builders.service';

@Module({
  imports: [ProvidersModule],
  controllers: [DiscoveryController, SavedBuildersController],
  providers: [CatalogService, SavedBuildersService],
})
export class DiscoveryModule {}
