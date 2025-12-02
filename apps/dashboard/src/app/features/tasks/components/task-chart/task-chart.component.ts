import { Component, Input, OnChanges, SimpleChanges, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

Chart.register(...registerables);

interface TaskStats {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  byPriority: { low: number; medium: number; high: number };
  byCategory: { [key: string]: number };
}

@Component({
  selector: 'app-task-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <h3 class="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Task Statistics</h3>
      
      <!-- Summary Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900 dark:to-blue-800 p-4 rounded-lg">
          <div class="text-2xl font-bold text-blue-700 dark:text-blue-200">{{stats.total}}</div>
          <div class="text-sm text-blue-600 dark:text-blue-300">Total Tasks</div>
        </div>
        <div class="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900 dark:to-yellow-800 p-4 rounded-lg">
          <div class="text-2xl font-bold text-yellow-700 dark:text-yellow-200">{{stats.todo}}</div>
          <div class="text-sm text-yellow-600 dark:text-yellow-300">To Do</div>
        </div>
        <div class="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900 dark:to-purple-800 p-4 rounded-lg">
          <div class="text-2xl font-bold text-purple-700 dark:text-purple-200">{{stats.inProgress}}</div>
          <div class="text-sm text-purple-600 dark:text-purple-300">In Progress</div>
        </div>
        <div class="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900 dark:to-green-800 p-4 rounded-lg">
          <div class="text-2xl font-bold text-green-700 dark:text-green-200">{{stats.done}}</div>
          <div class="text-sm text-green-600 dark:text-green-300">Completed</div>
        </div>
      </div>

      <!-- Charts -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 class="text-sm font-medium mb-3 text-gray-700 dark:text-gray-300">Status Distribution</h4>
          <canvas #statusChart></canvas>
        </div>
        <div>
          <h4 class="text-sm font-medium mb-3 text-gray-700 dark:text-gray-300">Priority Distribution</h4>
          <canvas #priorityChart></canvas>
        </div>
      </div>

      <!-- Completion Rate -->
      <div class="mt-6">
        <div class="flex justify-between items-center mb-2">
          <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Completion Rate</span>
          <span class="text-sm font-bold text-primary-600 dark:text-primary-400">{{completionRate}}%</span>
        </div>
        <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
          <div 
            class="bg-gradient-to-r from-primary-500 to-primary-600 h-3 rounded-full transition-all duration-500"
            [style.width.%]="completionRate"
          ></div>
        </div>
      </div>
    </div>
  `,
})
export class TaskChartComponent implements OnChanges, AfterViewInit {
  @Input() tasks: any[] = [];
  @ViewChild('statusChart') statusChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('priorityChart') priorityChartRef!: ElementRef<HTMLCanvasElement>;

  stats: TaskStats = {
    total: 0,
    todo: 0,
    inProgress: 0,
    done: 0,
    byPriority: { low: 0, medium: 0, high: 0 },
    byCategory: {},
  };

  completionRate = 0;
  private statusChart?: Chart;
  private priorityChart?: Chart;
  private isDark = false;

  ngAfterViewInit(): void {
    this.isDark = document.documentElement.classList.contains('dark');
    this.updateCharts();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tasks']) {
      this.calculateStats();
      if (this.statusChartRef && this.priorityChartRef) {
        this.updateCharts();
      }
    }
  }

  private calculateStats(): void {
    this.stats = {
      total: this.tasks.length,
      todo: this.tasks.filter((t) => t.status === 'todo').length,
      inProgress: this.tasks.filter((t) => t.status === 'in-progress').length,
      done: this.tasks.filter((t) => t.status === 'done').length,
      byPriority: {
        low: this.tasks.filter((t) => t.priority === 'low').length,
        medium: this.tasks.filter((t) => t.priority === 'medium').length,
        high: this.tasks.filter((t) => t.priority === 'high').length,
      },
      byCategory: {},
    };

    this.completionRate = this.stats.total > 0 
      ? Math.round((this.stats.done / this.stats.total) * 100) 
      : 0;
  }

  private updateCharts(): void {
    this.isDark = document.documentElement.classList.contains('dark');
    this.createStatusChart();
    this.createPriorityChart();
  }

  private createStatusChart(): void {
    if (this.statusChart) {
      this.statusChart.destroy();
    }

    const ctx = this.statusChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const textColor = this.isDark ? '#e5e7eb' : '#374151';
    const gridColor = this.isDark ? '#374151' : '#e5e7eb';

    this.statusChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['To Do', 'In Progress', 'Done'],
        datasets: [
          {
            data: [this.stats.todo, this.stats.inProgress, this.stats.done],
            backgroundColor: ['#f59e0b', '#8b5cf6', '#22c55e'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: textColor,
              padding: 15,
              font: { size: 12 },
            },
          },
        },
      },
    });
  }

  private createPriorityChart(): void {
    if (this.priorityChart) {
      this.priorityChart.destroy();
    }

    const ctx = this.priorityChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const textColor = this.isDark ? '#e5e7eb' : '#374151';
    const gridColor = this.isDark ? '#374151' : '#e5e7eb';

    this.priorityChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Low', 'Medium', 'High'],
        datasets: [
          {
            label: 'Tasks',
            data: [
              this.stats.byPriority.low,
              this.stats.byPriority.medium,
              this.stats.byPriority.high,
            ],
            backgroundColor: ['#3b82f6', '#f59e0b', '#ef4444'],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: false,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: textColor,
              stepSize: 1,
            },
            grid: {
              color: gridColor,
            },
          },
          x: {
            ticks: {
              color: textColor,
            },
            grid: {
              display: false,
            },
          },
        },
      },
    });
  }
}
