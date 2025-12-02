import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { TaskService, Task, TaskQueryParams } from '../services/task.service';
import { TaskStateService } from '../services/task-state.service';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { TaskListComponent } from '../components/task-list/task-list.component';
import { TaskFormComponent } from '../components/task-form/task-form.component';
import { TaskChartComponent } from '../components/task-chart/task-chart.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, TaskListComponent, TaskFormComponent, TaskChartComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  tasks: Task[] = [];
  loading = false;
  error: string | null = null;
  currentUser: any = null;
  showTaskForm = false;
  isDarkMode = false;

  constructor(
    private taskService: TaskService,
    public taskStateService: TaskStateService,
    private authService: AuthService,
    private themeService: ThemeService,
    private keyboardService: KeyboardService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getUser();
    
    // Subscribe to task state
    this.taskStateService.state$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.tasks = state.tasks;
        this.loading = state.loading;
        this.error = state.error;
      });

    // Subscribe to theme changes
    this.themeService.darkMode$
      .pipe(takeUntil(this.destroy$))
      .subscribe((isDark) => {
        this.isDarkMode = isDark;
      });

    // Subscribe to keyboard shortcuts
    this.keyboardService.shortcut$
      .pipe(takeUntil(this.destroy$))
      .subscribe((action) => {
        this.handleKeyboardShortcut(action);
      });

    // Load tasks
    this.loadTasks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadTasks(params?: TaskQueryParams): void {
    this.taskStateService.setLoading(true);
    this.taskService.getTasks(params).subscribe({
      next: (tasks) => {
        this.taskStateService.setTasks(tasks);
        this.taskStateService.setLoading(false);
      },
      error: (error) => {
        this.taskStateService.setError(error.error?.message || 'Failed to load tasks');
        this.taskStateService.setLoading(false);
      },
    });
  }

  onTaskCreated(task: Task): void {
    this.taskStateService.addTask(task);
    this.showTaskForm = false;
  }

  onTaskUpdated(task: Task): void {
    this.taskStateService.updateTask(task);
  }

  onTaskDeleted(taskId: string): void {
    this.taskStateService.removeTask(taskId);
  }

  onFilterChange(params: TaskQueryParams): void {
    this.loadTasks(params);
  }

  toggleTaskForm(): void {
    this.showTaskForm = !this.showTaskForm;
  }

  toggleDarkMode(): void {
    this.themeService.toggleTheme();
  }

  handleKeyboardShortcut(action: string): void {
    switch (action) {
      case 'new-task':
        this.toggleTaskForm();
        break;
      case 'toggle-dark-mode':
        this.toggleDarkMode();
        break;
      case 'close-modal':
        this.showTaskForm = false;
        break;
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
