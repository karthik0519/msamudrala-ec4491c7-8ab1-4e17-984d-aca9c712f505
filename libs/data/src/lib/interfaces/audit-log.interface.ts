export interface IAuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string | null;
  timestamp: Date;
  details: Record<string, any>;
}
