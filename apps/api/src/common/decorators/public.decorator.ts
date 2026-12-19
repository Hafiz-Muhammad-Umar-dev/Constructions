import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'cm:isPublic';

export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
