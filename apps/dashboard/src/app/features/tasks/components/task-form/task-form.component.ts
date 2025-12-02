import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { TaskService, Task, CreateTaskDto, UpdateTaskDto } from '../../services/task.service';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-form.component.html',
  styleUrls: ['./task-form.component.css'],
})
export class TaskFormComponent implements OnInit {
  @Input() task: Task | null = null;
  @Output() taskCreated = new EventEmitter<Task>();
  @Output() taskUpdated = new EventEmitter<Task>();
  @Output() cancel = new EventEmitter<void>();

  taskForm: FormGroup;
  loading = false;
  errorMessage: string | null = null;
  isEditMode = false;

  categoryOptions = ['Work', 'Personal', 'Other'];
  priorityOptions = ['low', 'medium', 'high'];
  statusOptions = ['todo', 'in-progress', 'done'];

  constructor(
    private fb: FormBuilder,
    private taskService: TaskService
  ) {
    this.taskForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(255)]],
      description: ['', [Validators.required]],
      category: ['Work', [Validators.required]],
      priority: ['medium', [Validators.required]],
      status: ['todo'],
    });
  }

  ngOnInit(): void {
    if (this.task) {
      this.isEditMode = true;
      this.taskForm.patchValue({
        title: this.task.title,
        description: this.task.description,
        category: this.task.category,
        priority: this.task.priority,
        status: this.task.status,
      });
    }
  }

  get title() {
    return this.taskForm.get('title');
  }

  get description() {
    return this.taskForm.get('description');
  }

  onSubmit(): void {
    if (this.taskForm.invalid) {
      return;
    }

    this.loading = true;
    this.errorMessage = null;

    if (this.isEditMode && this.task) {
      this.updateTask();
    } else {
      this.createTask();
    }
  }

  private createTask(): void {
    const taskData: CreateTaskDto = {
      title: this.taskForm.value.title,
      description: this.taskForm.value.description,
      category: this.taskForm.value.category,
      priority: this.taskForm.value.priority,
    };

    this.taskService.createTask(taskData).subscribe({
      next: (task) => {
        this.taskCreated.emit(task);
        this.taskForm.reset({
          category: 'Work',
          priority: 'medium',
          status: 'todo',
        });
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Failed to create task';
        this.loading = false;
      },
    });
  }

  private updateTask(): void {
    if (!this.task) return;

    const updates: UpdateTaskDto = {
      title: this.taskForm.value.title,
      description: this.taskForm.value.description,
      category: this.taskForm.value.category,
      priority: this.taskForm.value.priority,
      status: this.taskForm.value.status,
    };

    this.taskService.updateTask(this.task.id, updates).subscribe({
      next: (task) => {
        this.taskUpdated.emit(task);
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Failed to update task';
        this.loading = false;
      },
    });
  }

  onCancel(): void {
    this.cancel.emit();
  }
}
