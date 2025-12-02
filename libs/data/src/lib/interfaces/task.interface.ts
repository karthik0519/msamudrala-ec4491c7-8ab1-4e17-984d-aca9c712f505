export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TaskCategory = 'Work' | 'Personal' | 'Other';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface ITask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  category: TaskCategory;
  priority: TaskPriority;
  ownerId: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}
