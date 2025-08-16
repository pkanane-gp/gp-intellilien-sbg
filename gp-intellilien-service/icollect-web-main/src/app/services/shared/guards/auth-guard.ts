import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { inject } from '@angular/core';
import { AuthGuardData, createAuthGuard } from 'keycloak-angular';
import { GlobalsService } from '../globals.service';

const isAccessAllowed = async (
  route: ActivatedRouteSnapshot,
  _: RouterStateSnapshot,
  authData: AuthGuardData
): Promise<boolean | UrlTree> => {
  const { authenticated, grantedRoles, keycloak } = authData;
  if (!authenticated) {
    await keycloak.login({
      redirectUri: window.location.href
    });
    return false;
  }

  const globalsService = inject(GlobalsService);
  await globalsService.initGlobals();

  return true;
};

export const isAuthenticated = createAuthGuard<CanActivateFn>(isAccessAllowed);