import { ApplicationConfig, provideZoneChangeDetection, CSP_NONCE, inject } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideKeycloak, withAutoRefreshToken, AutoRefreshTokenService, UserActivityService, INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG, createInterceptorCondition, IncludeBearerTokenCondition, includeBearerTokenInterceptor } from 'keycloak-angular';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { environment } from '../environment/environment';

const urlCondition = createInterceptorCondition<IncludeBearerTokenCondition>({
  urlPattern: /.*/i,
  bearerPrefix: 'Bearer'
});

export const provideKeycloakAngular = () => provideKeycloak({
  config: {
    url: environment.ICOLLECT_KEYCLOAK_URL,
    realm: environment.ICOLLECT_KEYCLOAK_REALM,
    clientId: environment.ICOLLECT_KEYCLOAK_CLIENT_ID,
    credentials: {
      secret: environment.ICOLLECT_KEYCLOAK_CLIENT_SECRET
    },
  } as any,
  initOptions: {
    onLoad: 'check-sso',
    silentCheckSsoRedirectUri: window.location.origin + '/assets/silent-check-sso.html',
    pkceMethod: 'S256',
    checkLoginIframe: false,
  },
  features: [
    withAutoRefreshToken({
      onInactivityTimeout: 'logout',
      sessionTimeout: 600000
    }),
  ],
  providers: [AutoRefreshTokenService, UserActivityService],
})

export const appConfig: ApplicationConfig = {
  providers: [
    provideKeycloakAngular(),
    {
      provide: INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG,
      useValue: [urlCondition]
    },
    provideHttpClient(withInterceptors([includeBearerTokenInterceptor])),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    { 
      provide: CSP_NONCE,
      useValue: (globalThis as any).myRandomNonceValue
    },
  ]
};