import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface AppState {
  loading: boolean;
  error: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class StateService {
  private stateSubject = new BehaviorSubject<AppState>({
    loading: false,
    error: null,
  });

  public state$: Observable<AppState> = this.stateSubject.asObservable();

  constructor() {}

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
    });
  }

  clearError(): void {
    this.setError(null);
  }

  getState(): AppState {
    return this.stateSubject.value;
  }
}
