import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  createProjectSchema,
  projectListQuerySchema,
  updateProjectSchema,
  type CreateProjectInput,
  type ProjectListQueryInput,
  type UpdateProjectInput,
} from '@cm/validation';
import { PortfolioService } from './portfolio.service';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

@Roles('BUILDER')
@Controller()
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Public()
  @Get('providers/:providerProfileId/projects')
  listPublished(
    @Param('providerProfileId') providerProfileId: string,
    @Query(new ZodValidationPipe(projectListQuerySchema)) query: ProjectListQueryInput,
  ) {
    return this.portfolioService.listPublished(providerProfileId, query);
  }

  @Get('providers/:providerProfileId/projects/manage')
  listManage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerProfileId') providerProfileId: string,
  ) {
    return this.portfolioService.listManage(user.userId, providerProfileId);
  }

  @Post('providers/:providerProfileId/projects')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerProfileId') providerProfileId: string,
    @Body(new ZodValidationPipe(createProjectSchema)) body: CreateProjectInput,
  ) {
    return this.portfolioService.create(user.userId, providerProfileId, body);
  }

  @Patch('providers/:providerProfileId/projects/:projectId')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerProfileId') providerProfileId: string,
    @Param('projectId') projectId: string,
    @Body(new ZodValidationPipe(updateProjectSchema)) body: UpdateProjectInput,
  ) {
    return this.portfolioService.update(user.userId, providerProfileId, projectId, body);
  }

  @Delete('providers/:providerProfileId/projects/:projectId')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerProfileId') providerProfileId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.portfolioService.remove(user.userId, providerProfileId, projectId);
  }
}
