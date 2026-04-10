import { HttpRequest, HttpHandlerFn, HttpEvent } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

export function errorInterceptor(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
  // Add ngrok bypass header so requests don't hit the ngrok warning page
  const cloned = req.clone({
    setHeaders: {
      'ngrok-skip-browser-warning': 'true'
    }
  });

  return next(cloned).pipe(
    catchError(err => {
      console.error('HTTP Error:', err.status, err.message);
      return throwError(() => err);
    })
  );
}
