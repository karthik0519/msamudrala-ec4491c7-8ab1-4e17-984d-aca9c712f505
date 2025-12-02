import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async log(
    userId: string,
    action: string,
    resource: string,
    resourceId?: string,
    details?: Record<string, any>
  ): Promise<void> {
    const auditLog = this.auditLogRepository.create({
      userId,
      action,
      resource,
      resourceId: resourceId || null,
      details: details || {},
    });

    await this.auditLogRepository.save(auditLog);

    // Also log to console for development
    console.log(
      `[AUDIT] ${new Date().toISOString()} - User ${userId} performed ${action} on ${resource}${resourceId ? ` (${resourceId})` : ''}`
    );
  }

  async findAll(filters?: {
    userId?: string;
    action?: string;
    resource?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    page?: number;
  }): Promise<{ logs: AuditLog[]; total: number }> {
    const query = this.auditLogRepository.createQueryBuilder('audit_log')
      .leftJoinAndSelect('audit_log.user', 'user');

    if (filters?.userId) {
      query.andWhere('audit_log.userId = :userId', { userId: filters.userId });
    }

    if (filters?.action) {
      query.andWhere('audit_log.action = :action', { action: filters.action });
    }

    if (filters?.resource) {
      query.andWhere('audit_log.resource = :resource', { resource: filters.resource });
    }

    if (filters?.startDate) {
      query.andWhere('audit_log.timestamp >= :startDate', { startDate: filters.startDate });
    }

    if (filters?.endDate) {
      query.andWhere('audit_log.timestamp <= :endDate', { endDate: filters.endDate });
    }

    query.orderBy('audit_log.timestamp', 'DESC');

    const limit = filters?.limit || 50;
    const page = filters?.page || 1;
    const skip = (page - 1) * limit;

    query.skip(skip).take(limit);

    const [logs, total] = await query.getManyAndCount();

    return { logs, total };
  }
}
