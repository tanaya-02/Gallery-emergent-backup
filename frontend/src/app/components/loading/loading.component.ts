import { Component, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SceneService } from '../../services/scene.service';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-loading',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="loading-screen"
      [class.is-hidden]="hidden()"
      data-testid="loading-screen-overlay"
    >
      <!-- Cinematic top + bottom letterbox bars that recede when ready -->
      <span class="letterbox top" [class.is-out]="hidden()"></span>
      <span class="letterbox bottom" [class.is-out]="hidden()"></span>

      <!-- Film-strip motif -->
      <span class="film-strip" aria-hidden="true">
        <span *ngFor="let _ of strip"></span>
      </span>

      <div class="loading-stack">
        <span class="loading-roman">Roll · Film</span>
        <h1 class="loading-wordmark">
          <span>{{ config.brand.nameShort }}</span>
          <em>Clickography</em>
        </h1>
        <span class="loading-tag">{{ config.brand.tagline }}</span>

        <div class="loading-meta">
          <span class="loading-bar" [style.--p.%]="displayedPercent()"></span>
          <span class="loading-percent">{{ displayedPercent() }}<small>%</small></span>
        </div>
        <span class="loading-cue">Pre-Weddings · Weddings · Films</span>
      </div>
    </div>
  `,
})
export class LoadingComponent {
  private scene = inject(SceneService);
  readonly config = inject(SiteConfigService);
  readonly displayedPercent = signal(0);
  readonly hidden = signal(false);
  readonly strip = Array.from({ length: 14 });

  constructor() {
    effect((onCleanup) => {
      const target = this.scene.loadingProgress();
      let raf: number;
      const tick = () => {
        const cur = this.displayedPercent();
        if (cur < target) {
          this.displayedPercent.set(Math.min(target, cur + 1));
          raf = requestAnimationFrame(tick);
        } else if (target >= 100) {
          window.setTimeout(() => this.hidden.set(true), 700);
        }
      };
      raf = requestAnimationFrame(tick);
      onCleanup(() => cancelAnimationFrame(raf));
    });

    // Safety fallback — open the gallery doors after 6s regardless of texture loads.
    window.setTimeout(() => {
      if (!this.hidden()) {
        this.displayedPercent.set(100);
        window.setTimeout(() => this.hidden.set(true), 600);
      }
    }, 6000);
  }
}
