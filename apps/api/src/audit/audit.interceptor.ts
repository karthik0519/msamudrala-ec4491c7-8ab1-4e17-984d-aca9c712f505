import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditService } from './audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const method = request.method;
    const url = request.url;

    // Extract resource and action from request
    const resource = this.extractResource(url);
    const action = this.mapMethodToAction(method);

    return next.handle().pipe(
      tap(async (response) => {
        if (user && resource && action) {
          const resourceId = this.extractResourceId(url, response);
          
          await this.auditService.log(
            user.id,
            action,
            resource,
            resourceId,
            {
              method,
              url,
              statusCode: 200,
            }
          );
        }
      })
    );
  }

  private extractResource(url: string): string | null {
    // Extract resource from URL (e.g., /tasks -> tasks, /audit-log -> audit-log)
    const match = url.match(/^\/([^\/\?]+)/);
    return match ? match[1] : null;
  }

  private mapMethodToAction(method: string): string {
    const actionMap: Record<string, string> = {
      POST: 'create',
      GET: 'read',
      PUT: 'update',
      PATCH: 'update',
      DELETE: 'delete',
    };
    return actionMap[method] || 'unknown';
  }

  private extractResourceId(url: string, response: any): string | undefined {
    // Try to extract ID from URL
    const match = url.match(/\/([0-9a-f-]{36})/i);
    if (match) {
      return match[1];
    }

    // Try to extract ID from response
    if (response && typeof response === 'object' && response.id) {
      return response.id;
    }

    return undefined;
  }
}
