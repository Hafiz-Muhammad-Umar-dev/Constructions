import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import {
  paginationSchema,
  savedBuilderSchema,
  type PaginationInput,
  type SavedBuilderInput,
} from '@cm/validation';
import { SavedBuildersService } from './saved-builders.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

@Roles('CUSTOMER')
@Controller('saved-builders')
export class SavedBuildersController {
  constructor(private readonly savedBuildersService: SavedBuildersService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(paginationSchema)) query: PaginationInput,
  ) {
    return this.savedBuildersService.list(user.userId, query);
  }

  @Get(':providerProfileId')
  check(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerProfileId') providerProfileId: string,
  ) {
    return this.savedBuildersService.check(user.userId, providerProfileId);
  }

  @Post()
  add(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(savedBuilderSchema)) body: SavedBuilderInput,
  ) {
    return this.savedBuildersService.add(user.userId, body.providerProfileId);
  }

  @Delete(':providerProfileId')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerProfileId') providerProfileId: string,
  ) {
    return this.savedBuildersService.remove(user.userId, providerProfileId);
  }
}
