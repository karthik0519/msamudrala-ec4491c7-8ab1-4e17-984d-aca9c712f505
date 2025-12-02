import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'done';
  category: 'Work' | 'Personal' | 'Other';
  priority: 'low' | 'medium' | 'high';
  ownerId: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
  owner?: any;
  organization?: any;
}

export interface CreateTaskDto {
  title: string;
  description: string;
  category: 'Work' | 'Personal' | 'Other';
  priority: 'low' | 'medium' | 'high';
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  status?: 'todo' | 'in-progress' | 'done';
  category?: 'Work' | 'Personal' | 'Other';
  priority?: 'low' | 'medium' | 'high';
}

export interface TaskQueryParams {
  status?: string;
  category?: string;
  priority?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private readonly basePath = '/tasks';

  constructor(private apiService: ApiService) {}

  getTasks(params?: TaskQueryParams): Observable<Task[]> {
    return this.apiService.get<Task[]>(this.basePath, params).pipe(
      catchError((error) => {
        console.error('Error fetching tasks:', error);
        return throwError(() => error);
      })
    );
  }

  getTask(id: string): Observable<Task> {
    return this.apiService.get<Task>(`${this.basePath}/${id}`).pipe(
      catchError((error) => {
        console.error('Error fetching task:', error);
        return throwError(() => error);
      })
    );
  }

  createTask(task: CreateTaskDto): Observable<Task> {
    return this.apiService.post<Task>(this.basePath, task).pipe(
      catchError((error) => {
        console.error('Error creating task:', error);
        return throwError(() => error);
      })
    );
  }

  updateTask(id: string, task: UpdateTaskDto): Observable<Task> {
    return this.apiService.put<Task>(`${this.basePath}/${id}`, task).pipe(
      catchError((error) => {
        console.error('Error updating task:', error);
        return throwError(() => error);
      })
    );
  }

  deleteTask(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.basePath}/${id}`).pipe(
      catchError((error) => {
        console.error('Error deleting task:', error);
        return throwError(() => error);
      })
    );
  }
}
