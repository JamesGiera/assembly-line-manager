import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Turns every failed response into a single readable sentence and signs the
 * user out when the token is no longer accepted, so each component only has to
 * decide *where* to show the message, not how to dig it out of the response.
 */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // A 401 on the login call itself is "wrong credentials", not "session gone".
      if (error.status === 401 && !request.url.endsWith('/auth/login')) {
        auth.handleUnauthorized();
      }

      return throwError(() => new Error(toMessage(error)));
    }),
  );
};

function toMessage(error: HttpErrorResponse): string {
  if (error.status === 0) {
    return 'Cannot reach the API. Is the backend running?';
  }

  const body: unknown = error.error;
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message: unknown }).message;

    if (Array.isArray(message)) {
      return message.join('. ');
    }
    if (typeof message === 'string') {
      return message;
    }
  }

  return error.statusText || `Request failed with status ${error.status}`;
}
