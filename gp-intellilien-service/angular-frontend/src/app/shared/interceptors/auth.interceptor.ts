import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // Get the auth token
  const token = authService.getToken();

  // Check if this is an API request that needs authentication
  const isApiRequest = req.url.includes('/functions/v1/api/');
  const isAuditRequest = req.url.includes('/audit/log');

  // Only log important requests to reduce console noise
  if (isApiRequest && !isAuditRequest) {
    console.log(`🔍 AuthInterceptor: ${req.method} ${req.url}`);
  }

  // If we have a token and this is an API request, add the Authorization header
  if (token && isApiRequest) {
    if (!isAuditRequest) {
      console.log(`🔐 Adding auth header to ${req.method} ${req.url}`);
    }

    const authReq = req.clone({
      setHeaders: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    return next(authReq);
  }

  // For audit requests without token, fail silently to avoid spam during auth flow
  if (isAuditRequest && !token) {
    // Silently skip audit logging during auth initialization
    return next(req);
  }

  // For other API requests without token, warn but continue
  if (isApiRequest && !token) {
    console.warn(`⚠️ API request without token: ${req.method} ${req.url}`);
  }

  return next(req);
};