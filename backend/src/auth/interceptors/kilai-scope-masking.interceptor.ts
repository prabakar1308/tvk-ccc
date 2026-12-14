import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  isKilaiScopedUser,
  maskResponseForKilaiScope,
} from '../utils/kilai-masking.util';

@Injectable()
export class KilaiScopeMaskingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request?.user;
    const url = String(request?.originalUrl || request?.url || '');

    if (!isKilaiScopedUser(user) || url.startsWith('/auth')) {
      return next.handle();
    }

    return next.handle().pipe(
      map((data) => maskResponseForKilaiScope(data, user)),
    );
  }
}
