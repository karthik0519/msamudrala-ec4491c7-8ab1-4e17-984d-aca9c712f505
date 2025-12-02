import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../entities/task.entity';
import { User } from '../entities/user.entity';
import { CreateTaskDto, UpdateTaskDto, TaskQueryDto } from '@workspace/data';
import { RbacUtils } from '@workspace/auth';
import { OrganizationsService } from '../organizations/organizations.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    private organizationsService: OrganizationsService,
    private auditService: AuditService,
  ) {}

  async create(createTaskDto: CreateTaskDto, user: User): Promise<Task> {
    // Check if user has permission to create tasks
    const hasPermission = await RbacUtils.hasPermission(user, 'tasks', 'create');
    if (!hasPermission) {
      throw new ForbiddenException('You do not have permission to create tasks');
    }

    // Validate required fields
    if (!createTaskDto.title || !createTaskDto.description) {
      throw new BadRequestException('Title and description are required');
    }

    const task = this.tasksRepository.create({
      ...createTaskDto,
      ownerId: user.id,
      organizationId: user.organizationId,
      status: 'todo',
    });

    const savedTask = await this.tasksRepository.save(task);

    // Log audit event
    await this.auditService.log(
      user.id,
      'create',
      'tasks',
      savedTask.id,
      { title: savedTask.title }
    );

    return savedTask;
  }

  async findAll(user: User, query?: TaskQueryDto): Promise<Task[]> {
    // Get accessible organizations based on user role
    const orgHierarchy = await this.organizationsService.getOrganizationHierarchyMap();
    const accessibleOrgIds = RbacUtils.getAccessibleOrganizations(user, orgHierarchy);

    const queryBuilder = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.owner', 'owner')
      .leftJoinAndSelect('task.organization', 'organization')
      .where('task.organizationId IN (:...orgIds)', { orgIds: accessibleOrgIds });

    // Apply filters
    if (query?.status) {
      queryBuilder.andWhere('task.status = :status', { status: query.status });
    }

    if (query?.category) {
      queryBuilder.andWhere('task.category = :category', { category: query.category });
    }

    if (query?.priority) {
      queryBuilder.andWhere('task.priority = :priority', { priority: query.priority });
    }

    // Apply sorting
    const sortBy = query?.sortBy || 'createdAt';
    const sortOrder = query?.sortOrder || 'DESC';
    queryBuilder.orderBy(`task.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Apply pagination
    if (query?.limit) {
      queryBuilder.take(query.limit);
      if (query.page) {
        queryBuilder.skip((query.page - 1) * query.limit);
      }
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string, user: User): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: ['owner', 'organization'],
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Check if user can access this task
    const orgHierarchy = await this.organizationsService.getOrganizationHierarchyMap();
    const canAccess = RbacUtils.canAccessOrganization(
      user,
      task.organizationId,
      orgHierarchy
    );

    if (!canAccess) {
      throw new ForbiddenException('You do not have access to this task');
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto, user: User): Promise<Task> {
    // Check if user has permission to update tasks
    const hasPermission = await RbacUtils.hasPermission(user, 'tasks', 'update');
    if (!hasPermission) {
      throw new ForbiddenException('You do not have permission to update tasks');
    }

    // This also verifies task is within user's organizational scope
    const task = await this.findOne(id, user);

    // Validate updated fields
    if (updateTaskDto.title !== undefined && !updateTaskDto.title) {
      throw new BadRequestException('Title cannot be empty');
    }

    Object.assign(task, updateTaskDto);
    const updatedTask = await this.tasksRepository.save(task);

    // Log audit event
    await this.auditService.log(
      user.id,
      'update',
      'tasks',
      task.id,
      { changes: updateTaskDto }
    );

    return updatedTask;
  }

  async remove(id: string, user: User): Promise<void> {
    // Check if user has permission to delete tasks
    const hasPermission = await RbacUtils.hasPermission(user, 'tasks', 'delete');
    if (!hasPermission) {
      throw new ForbiddenException('You do not have permission to delete tasks');
    }

    // This also verifies task is within user's organizational scope
    const task = await this.findOne(id, user);

    // Remove task (referential integrity is maintained by TypeORM)
    await this.tasksRepository.remove(task);

    // Log audit event
    await this.auditService.log(
      user.id,
      'delete',
      'tasks',
      id,
      { title: task.title }
    );
  }
}
