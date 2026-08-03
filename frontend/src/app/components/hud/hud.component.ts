import { Component, computed, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AudioService } from '../../services/audio.service';
import { SceneService } from '../../services/scene.service';
import { GalleryDataService } from '../../services/gallery-data.service';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-hud',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="hud" [class.is-hidden]="!visible" aria-hidden="false">
      <!-- Top Left — Wordmark -->
      <div class="hud-corner top-left" data-testid="hud-wordmark">
        <span class="wordmark">{{ config.brand.nameShort }} <em>Clickography</em></span>
        <span class="wordmark-tag">Featured Photography</span>
      </div>

      <!-- Top Right — Audio toggle -->
      <div class="hud-corner top-right">
        <button
          class="audio-toggle"
          [class.is-on]="audio.isOn()"
          (click)="audio.toggle()"
          data-testid="audio-toggle-button"
          [attr.aria-pressed]="audio.isOn()"
          aria-label="Toggle ambient sound"
        >
          <span class="bars" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
          </span>
          <span>{{ audio.isOn() ? 'Sound · On' : 'Sound · Off' }}</span>
        </button>
      </div>

      <!-- Bottom Left — Section indicator -->
      <div class="hud-corner bottom-left" data-testid="section-indicator">
        <div class="section-indicator">
          <span class="num-current">{{ paddedSection() }}</span>
          <span class="num-total">/ 04</span>
          <span class="section-title">{{ currentTitle() }}</span>
        </div>
      </div>

      <!-- Bottom Right — Scroll prompt -->
      <div class="hud-corner bottom-right">
        <div
          class="scroll-prompt"
          [class.is-hidden]="scene.currentSection() > 1"
          data-testid="scroll-prompt-indicator"
        >
          <span>Scroll</span>
          <span class="line"></span>
        </div>
      </div>
    </div>

    <!-- Free-floating editorial caption per section -->
    <p
      class="section-caption"
      [class.is-visible]="visible"
      [style.top.%]="50"
      [style.left]="'8%'"
      [style.transform]="'translateY(-50%)'"
      data-testid="section-caption"
    >
      {{ currentCaption() }}
    </p>
  `,
})
export class HudComponent {
  @Input() visible = true;
  readonly audio = inject(AudioService);
  readonly scene = inject(SceneService);
  readonly data = inject(GalleryDataService);
  readonly config = inject(SiteConfigService);

  readonly paddedSection = computed(() => String(this.scene.currentSection()).padStart(2, '0'));
  readonly currentTitle = computed(() => this.data.sections[this.scene.currentSection() - 1]?.title ?? '');
  readonly currentCaption = computed(() => this.data.sections[this.scene.currentSection() - 1]?.caption ?? '');
}
