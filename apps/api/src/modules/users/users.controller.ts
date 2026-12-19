import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  updateUserProfileSchema,
  updateUserSettingsSchema,
  type UpdateUserProfileInput,
  type UpdateUserSettingsInput,
} from '@cm/validation';
import { UsersService } from './users.service';
import { CurrentUser } from '../../common/decorators/request.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMe(user.userId);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateUserProfileSchema)) body: UpdateUserProfileInput,
  ) {
    return this.usersService.updateMe(user.userId, body);
  }

  @Patch('me/settings')
  updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateUserSettingsSchema)) body: UpdateUserSettingsInput,
  ) {
    return this.usersService.updateSettings(user.userId, body);
  }
}
