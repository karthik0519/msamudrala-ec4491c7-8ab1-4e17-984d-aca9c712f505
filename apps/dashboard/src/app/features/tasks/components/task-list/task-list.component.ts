import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task, TaskQueryParams } from '../../services/task.service';
import { TaskCardComponent } from '../task-card/task-card.component';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TaskCardComponent],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.css'],
})
export class TaskListComponent {
  @Input() tasks: Task[] = [];
  @Output() taskUpdated = new EventEmitter<Task>();
  @Output() taskDeleted = new EventEmitter<string>();
  @Output() filterChange = new EventEmitter<TaskQueryParams>();

  // Filter options
  statusFilter: string = '';
  categoryFilter: string = '';
  priorityFilter: string = '';
  sortBy: string = 'createdAt';
  sortOrder: 'asc' | 'desc' = 'desc';

  statusOptions = ['', 'todo', 'in-progress', 'done'];
  categoryOptions = ['', 'Work', 'Personal', 'Other'];
  priorityOptions = ['', 'low', 'medium', 'high'];
  sortOptions = [
    { value: 'createdAt', label: 'Date Created' },
    { value: 'updatedAt', label: 'Date Updated' },
    { value: 'title', label: 'Title' },
    { value: 'priority', label: 'Priority' },
  ];

  onFilterChange(): void {
    const params: TaskQueryParams = {};
    
    if (this.statusFilter) params.status = this.statusFilter;
    if (this.categoryFilter) params.category = this.categoryFilter;
    if (this.priorityFilter) params.priority = this.priorityFilter;
    if (this.sortBy) params.sortBy = this.sortBy;
    if (this.sortOrder) params.sortOrder = this.sortOrder;

    // Save preferences to localStorage
    this.savePreferences();

    this.filterChange.emit(params);
  }

  toggleSortOrder(): void {
    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    this.onFilterChange();
  }

  clearFilters(): void {
    this.statusFilter = '';
    this.categoryFilter = '';
    this.priorityFilter = '';
    this.sortBy = 'createdAt';
    this.sortOrder = 'desc';
    this.onFilterChange();
  }

  onTaskUpdated(task: Task): void {
    this.taskUpdated.emit(task);
  }

  onTaskDeleted(taskId: string): void {
    this.taskDeleted.emit(taskId);
  }

  private savePreferences(): void {
    const preferences = {
      statusFilter: this.statusFilter,
      categoryFilter: this.categoryFilter,
      priorityFilter: this.priorityFilter,
      sortBy: this.sortBy,
      sortOrder: this.sortOrder,
    };
    localStorage.setItem('taskPreferences', JSON.stringify(preferences));
  }

  ngOnInit(): void {
    this.loadPreferences();
  }

  private loadPreferences(): void {
    const saved = localStorage.getItem('taskPreferences');
    if (saved) {
      const preferences = JSON.parse(saved);
      this.statusFilter = preferences.statusFilter || '';
      this.categoryFilter = preferences.categoryFilter || '';
      this.priorityFilter = preferences.priorityFilter || '';
      this.sortBy = preferences.sortBy || 'createdAt';
      this.sortOrder = preferences.sortOrder || 'desc';
    }
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      'todo': 'bg-gray-100 text-gray-800',
      'in-progress': 'bg-blue-100 text-blue-800',
      'done': 'bg-green-100 text-green-800',
    };
    return classes[status] || 'bg-gray-100 text-gray-800';
  }

  getPriorityBadgeClass(priority: string): string {
    const classes: Record<string, string> = {
      'low': 'bg-green-100 text-green-800',
      'medium': 'bg-yellow-100 text-yellow-800',
      'high': 'bg-red-100 text-red-800',
    };
    return classes[priority] || 'bg-gray-100 text-gray-800';
  }
}
