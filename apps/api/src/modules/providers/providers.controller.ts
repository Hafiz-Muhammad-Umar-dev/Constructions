import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import {
  providerSearchSchema,
  updateProviderProfileSchema,
  type ProviderSearchInput,
  type UpdateProviderProfileInput,
} from '@cm/validation';
import { ProvidersService } from './providers.service';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

@Roles('BUILDER')
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Public()
  @Get()
  list(@Query(new ZodValidationPipe(providerSearchSchema)) query: ProviderSearchInput) {
    return this.providersService.search(query);
  }

  @Get('me')
  getMine(@CurrentUser() user: AuthenticatedUser) {
    return this.providersService.listMine(user.userId);
  }

  @Public()
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.providersService.getPublicDetail(id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateProviderProfileSchema)) body: UpdateProviderProfileInput,
  ) {
    return this.providersService.update(user.userId, id, body);
  }
}
