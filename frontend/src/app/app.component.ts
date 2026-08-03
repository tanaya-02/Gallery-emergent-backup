import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, signal, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SceneService } from './services/scene.service';
import { GalleryDataService } from './services/gallery-data.service';
import { SiteConfigService } from './services/site-config.service';
import { Photo } from './models/photo.model';
import { HudComponent } from './components/hud/hud.component';
import { LoadingComponent } from './components/loading/loading.component';
import { LightboxComponent } from './components/lightbox/lightbox.component';
import { HeroComponent } from './components/hero/hero.component';
import { FilmsComponent } from './components/films/films.component';
import { TestimonialsComponent } from './components/testimonials/testimonials.component';
import { ContactComponent } from './components/contact/contact.component';
import { FloatingActionsComponent } from './components/floating-actions/floating-actions.component';
import { FooterComponent } from './components/footer/footer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    HudComponent,
    LoadingComponent,
    LightboxComponent,
    HeroComponent,
    FilmsComponent,
    TestimonialsComponent,
    ContactComponent,
    FloatingActionsComponent,
    FooterComponent,
  ],
  template: `
    <!-- Three.js canvas (fixed, fades during gallery scroll range) -->
    <canvas
      #canvas
      class="scene-canvas"
      [style.opacity]="scene.canvasOpacity()"
      [style.pointer-events]="scene.canvasOpacity() > 0.6 ? 'auto' : 'none'"
      data-testid="lensaura-canvas"
    ></canvas>

    <!-- Page flow -->
    <main class="site-main">
      <!-- 1. Cinematic hero video -->
      <app-hero />

      <!-- 2. The 3D Three.js gallery — wrapped in a spacer that drives ScrollTrigger -->
      <section
        class="gallery-stage"
        data-testid="gallery-stage"
        [attr.aria-label]="'Featured Photography — Immersive 3D Gallery'"
      >
        <!-- Section preface visible just before the 3D scene takes over -->
        <header class="gallery-preface">
          <span class="chapter-roman">An Interlude</span>
          <h2 class="chapter-title"><em>Photography</em><br>Collection</h2>
          <p class="chapter-lede">
            Scroll into the gallery — a curated room of stills from this year's weddings.
            Click any frame to expand it.
          </p>
        </header>
        <div class="scroll-spacer" data-testid="scroll-spacer" aria-hidden="true"></div>
      </section>

      <!-- 3. Films -->
      <app-films />

      <!-- 4. Testimonials -->
      <app-testimonials />

      <!-- 5. Contact / Booking -->
      <app-contact />

      <!-- 6. Footer -->
      <app-footer />
    </main>

    <!-- HUD overlay (only during gallery scroll range) -->
    <app-hud [visible]="scene.canvasOpacity() > 0.4" />

    <!-- Lightbox -->
    <app-lightbox
      [photo]="activePhoto()"
      (close)="activePhoto.set(null)"
    />

    <!-- Loading screen -->
    <app-loading />

    <!-- Floating Instagram + WhatsApp buttons (always visible) -->
    <app-floating-actions />

    <!-- Custom cursor -->
    <div
      class="cursor-ring"
      [class.is-hover]="hovering()"
      [style.transform]="cursorRingTransform()"
    ></div>
    <div
      class="cursor-dot"
      [style.transform]="cursorDotTransform()"
    ></div>
  `,
})
export class AppComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  readonly scene = inject(SceneService);
  readonly data = inject(GalleryDataService);
  readonly config = inject(SiteConfigService);

  readonly activePhoto = signal<Photo | null>(null);
  readonly hovering = signal(false);

  readonly cursorDot = signal({ x: -100, y: -100 });
  readonly cursorRing = signal({ x: -100, y: -100 });

  cursorDotTransform(): string {
    const { x, y } = this.cursorDot();
    return `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  }
  cursorRingTransform(): string {
    const { x, y } = this.cursorRing();
    return `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  }

  ngAfterViewInit(): void {
    this.scene.init(this.canvasRef.nativeElement, this.canvasRef.nativeElement.parentElement!);
    this.scene.setPhotoClickHandler((photo) => this.activePhoto.set(photo));
    this.scene.setHoverHandler((h) => this.hovering.set(h));
    this.animateCursor();
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    this.cursorDot.set({ x: e.clientX, y: e.clientY });
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.activePhoto()) this.activePhoto.set(null);
  }

  private animateCursor(): void {
    let rx = -100, ry = -100;
    const tick = () => {
      const { x, y } = this.cursorDot();
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      this.cursorRing.set({ x: rx, y: ry });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  ngOnDestroy(): void {
    this.scene.dispose();
  }
}
