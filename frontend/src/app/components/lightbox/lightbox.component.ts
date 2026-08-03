import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Photo } from '../../models/photo.model';

@Component({
  selector: 'app-lightbox',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="lightbox"
      [class.is-open]="!!photo"
      data-testid="expanded-photo-lightbox"
      (click)="onBackdropClick($event)"
    >
      <button
        type="button"
        class="lightbox-close"
        (click)="close.emit()"
        data-testid="lightbox-close-button"
        aria-label="Close fullscreen photograph"
      >
        <span>Close</span>
        <span class="x" aria-hidden="true"></span>
      </button>

      <ng-container *ngIf="photo">
        <div class="lightbox-frame" (click)="$event.stopPropagation()">
          <img
            class="lightbox-img"
            [src]="photo.url"
            [alt]="photo.title"
            data-testid="lightbox-image"
          />
          <div class="lightbox-meta">
            <span class="lightbox-title">{{ photo.title }}</span>
            <span class="lightbox-caption">{{ photo.caption }}</span>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class LightboxComponent {
  @Input() photo: Photo | null = null;
  @Output() close = new EventEmitter<void>();

  onBackdropClick(_e: MouseEvent): void {
    this.close.emit();
  }
}
