import { Component, inject, signal, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="hero" data-testid="hero-section">
      <!-- Fullscreen cinematic video -->
      <video
        #video
        class="hero-video"
        [poster]="config.heroPosterUrl"
        autoplay
        muted
        loop
        playsinline
        preload="auto"
        (canplay)="videoReady.set(true)"
        (error)="videoFailed.set(true)"
        data-testid="hero-video"
      >
        <source [src]="config.heroVideoUrl" type="video/mp4" />
      </video>

      <!-- Cinematic black vignette + warm spotlight overlay -->
      <div class="hero-vignette" aria-hidden="true"></div>
      <div class="hero-grain" aria-hidden="true"></div>

      <!-- Editorial title block -->
      <div class="hero-copy">
        <span class="hero-eyebrow" data-testid="hero-eyebrow">
          <span class="hero-bullet"></span>
          {{ config.brand.subtag }}
        </span>
        <h1 class="hero-title" data-testid="hero-title">
          <span class="hero-line">{{ config.brand.nameShort }}</span>
          <span class="hero-line is-italic">Clickography</span>
        </h1>
        <p class="hero-sub" data-testid="hero-tagline">
          {{ config.brand.tagline }} —
          <em>a love story, frame by frame.</em>
        </p>

        <div class="hero-ctas" data-testid="hero-ctas">
          <a
            class="btn btn-primary"
            (click)="scrollToContact($event)"
            href="#contact"
            data-testid="hero-cta-book"
          >
            Book Your Wedding
            <span class="btn-arrow" aria-hidden="true">→</span>
          </a>
          <a
            class="btn btn-ghost"
            [href]="config.whatsappLink('Hi Gaurav, I would like to enquire about a pre-wedding shoot.')"
            target="_blank"
            rel="noopener"
            data-testid="hero-cta-whatsapp"
          >
            Enquire for Pre-Wedding Shoot
          </a>
        </div>
      </div>

      <!-- Scroll hint -->
      <div class="hero-scroll-hint" data-testid="hero-scroll-hint">
        <span class="hint-label">Scroll</span>
        <span class="hint-line"></span>
        <span class="hint-label">Enter the Gallery</span>
      </div>
    </section>
  `,
})
export class HeroComponent implements AfterViewInit {
  @ViewChild('video') videoRef?: ElementRef<HTMLVideoElement>;
  readonly config = inject(SiteConfigService);
  readonly videoReady = signal(false);
  readonly videoFailed = signal(false);

  ngAfterViewInit(): void {
    // Some browsers (mobile Safari) block autoplay until the play() is awaited.
    const v = this.videoRef?.nativeElement;
    if (v) {
      v.muted = true;
      v.play().catch(() => { /* autoplay blocked — poster will stay */ });
    }
  }

  scrollToContact(e: Event): void {
    e.preventDefault();
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
