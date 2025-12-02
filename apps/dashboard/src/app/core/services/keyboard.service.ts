import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: string;
}

@Injectable({
  providedIn: 'root',
})
export class KeyboardService {
  private shortcutSubject = new Subject<string>();
  public shortcut$ = this.shortcutSubject.asObservable();

  private shortcuts: KeyboardShortcut[] = [
    { key: 'n', ctrl: true, action: 'new-task' },
    { key: 'f', ctrl: true, action: 'focus-search' },
    { key: 'd', ctrl: true, shift: true, action: 'toggle-dark-mode' },
    { key: '?', shift: true, action: 'show-shortcuts' },
    { key: 'Escape', action: 'close-modal' },
  ];

  constructor() {
    this.initializeListeners();
  }

  private initializeListeners(): void {
    document.addEventListener('keydown', (event: KeyboardEvent) => {
      this.handleKeyPress(event);
    });
  }

  private handleKeyPress(event: KeyboardEvent): void {
    const matchedShortcut = this.shortcuts.find((shortcut) => {
      return (
        shortcut.key.toLowerCase() === event.key.toLowerCase() &&
        (shortcut.ctrl === undefined || shortcut.ctrl === event.ctrlKey || shortcut.ctrl === event.metaKey) &&
        (shortcut.shift === undefined || shortcut.shift === event.shiftKey) &&
        (shortcut.alt === undefined || shortcut.alt === event.altKey)
      );
    });

    if (matchedShortcut) {
      event.preventDefault();
      this.shortcutSubject.next(matchedShortcut.action);
    }
  }

  getShortcuts(): KeyboardShortcut[] {
    return this.shortcuts;
  }
}
