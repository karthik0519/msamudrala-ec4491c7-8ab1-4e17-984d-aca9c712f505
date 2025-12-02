import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Task, UpdateTaskDto } from '../../services/task.service';
import { TaskService } from '../../services/task.service';
import { TaskFormComponent } from '../task-form/task-form.component';

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [CommonModule, TaskFormComponent],
  templateUrl: './task-card.component.html',
  styleUrls: ['./task-card.component.css'],
})
export class TaskCardComponent {
  @Input() task!: Task;
  @Output() taskUpdated = new EventEmitter<Task>();
  @Output() taskDeleted = new EventEmitter<string>();

  showEditForm = false;
  showDeleteConfirm = false;
  deleting = false;
  errorMessage: string | null = null;

  constructor(private taskService: TaskService) {}

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      'todo': 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200',
      'in-progress': 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200',
      'done': 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200',
    };
    return classes[status] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
  }

  getPriorityBadgeClass(priority: string): string {
    const classes: Record<string, string> = {
      'low': 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200',
      'medium': 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200',
      'high': 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200',
    };
    return classes[priority] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
  }

  getCategoryBadgeClass(category: string): string {
    const classes: Record<string, string> = {
      'Work': 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200',
      'Personal': 'bg-pink-100 dark:bg-pink-900 text-pink-800 dark:text-pink-200',
      'Other': 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200',
    };
    return classes[category] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  toggleEditForm(): void {
    this.showEditForm = !this.showEditForm;
    this.errorMessage = null;
  }

  onTaskUpdated(task: Task): void {
    this.taskUpdated.emit(task);
    this.showEditForm = false;
  }

  confirmDelete(): void {
    this.showDeleteConfirm = true;
    this.errorMessage = null;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
  }

  deleteTask(): void {
    this.deleting = true;
    this.errorMessage = null;

    this.taskService.deleteTask(this.task.id).subscribe({
      next: () => {
        this.taskDeleted.emit(this.task.id);
        this.deleting = false;
        this.showDeleteConfirm = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Failed to delete task';
        this.deleting = false;
      },
    });
  }

  quickStatusChange(newStatus: 'todo' | 'in-progress' | 'done'): void {
    const updates: UpdateTaskDto = { status: newStatus };
    
    this.taskService.updateTask(this.task.id, updates).subscribe({
      next: (task) => {
        this.taskUpdated.emit(task);
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Failed to update task status';
      },
    });
  }
}
