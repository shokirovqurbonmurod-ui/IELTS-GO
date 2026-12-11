import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { PermissionKey } from '@ea/shared';

export interface RequestUser {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export const IS_PUBLIC_KEY = 'isPublic';
/** Opt a route out of the global JWT guard. Everything is private by default. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const PERMISSIONS_KEY = 'permissions';
/** Require ALL listed permissions (RBAC). */
export const RequirePermissions = (...perms: PermissionKey[]) => SetMetadata(PERMISSIONS_KEY, perms);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): RequestUser => {
  return ctx.switchToHttp().getRequest().user;
});
