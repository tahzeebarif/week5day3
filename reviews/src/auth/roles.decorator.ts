import { SetMetadata } from '@nestjs/common';
import { ROLES_KEY } from './roles.guard';

// Usage: @Roles('admin', 'superadmin')
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
