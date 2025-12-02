import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Task } from './task.service';

export interface TaskState {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  selectedTask: Task | null;
}

@Injectable({
  providedIn: 'root',
})
export class TaskStateService {
  private stateSubject = new BehaviorSubject<TaskState>({
    tasks: [],
    loading: false,
    error: null,
    selectedTask: null,
  });

  public state$: Observable<TaskState> = this.stateSubject.asObservable();

  constructor() {}

  getState(): TaskState {
    return this.stateSubject.value;
  }

  setTasks(tasks: Task[]): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      tasks,
      error: null,
    });
  }

  addTask(task: Task): void {
    const currentTasks = this.stateSubject.value.tasks;
    this.stateSubject.next({
      ...this.stateSubject.value,
      tasks: [task, ...currentTasks],
      error: null,
    });
  }

  updateTask(updatedTask: Task): void {
    const currentTasks = this.stateSubject.value.tasks;
    const tasks = currentTasks.map((task) =>
      task.id === updatedTask.id ? updatedTask : task
    );
    this.stateSubject.next({
      ...this.stateSubject.value,
      tasks,
      error: null,
    });
  }

  removeTask(taskId: string): void {
    const currentTasks = this.stateSubject.value.tasks;
    const tasks = currentTasks.filter((task) => task.id !== taskId);
    this.stateSubject.next({
      ...this.stateSubject.value,
      tasks,
      error: null,
    });
  }

  setLoading(loading: boolean): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      loading,
    });
  }

  setError(error: string | null): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      error,
      loading: false,
    });
  }

  clearError(): void {
    this.setError(null);
  }

  setSelectedTask(task: Task | null): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      selectedTask: task,
    });
  }

  // Optimistic update - update UI immediately, rollback on error
  optimisticUpdate(taskId: string, updates: Partial<Task>): Task | null {
    const currentTasks = this.stateSubject.value.tasks;
    const taskIndex = currentTasks.findIndex((t) => t.id === taskId);
    
    if (taskIndex === -1) return null;

    const originalTask = currentTasks[taskIndex];
    const updatedTask = { ...originalTask, ...updates };
    
    const tasks = [...currentTasks];
    tasks[taskIndex] = updatedTask;
    
    this.stateSubject.next({
      ...this.stateSubject.value,
      tasks,
    });

    return originalTask;
  }

  rollbackUpdate(originalTask: Task): void {
    this.updateTask(originalTask);
  }
}
