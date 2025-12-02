import { TaskStatus, TaskCategory, TaskPriority } from '../interfaces';

export interface CreateTaskDto {
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  status?: TaskStatus;
  category?: TaskCategory;
  priority?: TaskPriority;
}

export interface TaskQueryDto {
  status?: TaskStatus;
  category?: TaskCategory;
  priority?: TaskPriority;
  sortBy?: 'createdAt' | 'updatedAt' | 'title' | 'priority';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}
