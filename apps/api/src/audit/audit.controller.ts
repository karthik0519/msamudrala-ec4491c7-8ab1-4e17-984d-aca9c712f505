import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '@workspace/auth';
import { AuditLogQueryDto } from '@workspace/data';

@Controller('audit-log')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Owner', 'Admin')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  async findAll(@Query() query: AuditLogQueryDto) {
    const filters = {
      userId: query.userId,
      action: query.action,
      resource: query.resource,
      startDate: query.startDate,
      endDate: query.endDate,
      limit: query.limit,
      page: query.page,
    };

    return this.auditService.findAll(filters);
  }
}
