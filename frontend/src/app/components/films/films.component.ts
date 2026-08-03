import { Component, inject, AfterViewInit, ElementRef, ViewChildren, QueryList } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteConfigService } from '../../services/site-config.service';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

interface Film {
  id: string;
  title: string;
  couple: string;
  location: string;
  year: string;
  duration: string;
  videoSrc: string;
  poster: string;
  excerpt: string;
}

@Component({
  selector: 'app-films',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- ===== Chapter I: Pre-Wedding Films ===== -->
    <section class="chapter" id="pre-wedding" data-testid="prewedding-section">
      <header class="chapter-head reveal">
        <span class="chapter-roman">Chapter I</span>
        <h2 class="chapter-title">
          <em>Pre-Wedding</em><br>Films
        </h2>
        <p class="chapter-lede">
          The slow burn before the vow. Travel, ritual and the hush
          between two heartbeats — shot like a feature, edited like a love letter.
        </p>
      </header>

      <div class="film-reel" data-testid="prewedding-reel">
        <article
          *ngFor="let f of preWeddings; let i = index"
          class="reel-card"
          data-testid="prewedding-card"
        >
          <div class="reel-media">
            <video
              #vid
              class="reel-video"
              [src]="f.videoSrc"
              [poster]="f.poster"
              autoplay
              muted
              loop
              playsinline
              preload="metadata"
              data-testid="prewedding-video"
            ></video>
            <div class="reel-shade" aria-hidden="true"></div>
            <span class="reel-tape">{{ f.duration }} · {{ f.year }}</span>
            <div class="reel-caption">
              <span class="reel-num">{{ pad(i + 1) }}</span>
              <span class="reel-couple">{{ f.couple }}</span>
              <h3 class="reel-title"><em>{{ f.title }}</em></h3>
              <span class="reel-place">{{ f.location }}</span>
            </div>
          </div>
          <p class="reel-excerpt">{{ f.excerpt }}</p>
        </article>
      </div>

      <div class="chapter-cta reveal">
        <span class="cta-rule"></span>
        <a
          class="cta-link"
          [href]="config.whatsappLink('Hi Gaurav, I want to book a pre-wedding shoot.')"
          target="_blank"
          rel="noopener"
          data-testid="prewedding-cta-whatsapp"
        >
          <span>Enquire for a Pre-Wedding Shoot</span>
          <span class="cta-arrow" aria-hidden="true">→</span>
        </a>
        <span class="cta-rule"></span>
      </div>
    </section>

    <!-- ===== Chapter II: Wedding Films ===== -->
    <section class="chapter is-alt" id="weddings" data-testid="weddings-section">
      <header class="chapter-head reveal">
        <span class="chapter-roman">Chapter II</span>
        <h2 class="chapter-title">
          Wedding<br><em>Films</em>
        </h2>
        <p class="chapter-lede">
          Three days of fire, family and feasting — distilled into the kind
          of film you'll play on every anniversary.
        </p>
      </header>

      <div class="film-reel" data-testid="wedding-reel">
        <article
          *ngFor="let f of weddings; let i = index"
          class="reel-card"
          data-testid="wedding-card"
        >
          <div class="reel-media">
            <video
              #vid
              class="reel-video"
              [src]="f.videoSrc"
              [poster]="f.poster"
              autoplay
              muted
              loop
              playsinline
              preload="metadata"
              data-testid="wedding-video"
            ></video>
            <div class="reel-shade" aria-hidden="true"></div>
            <span class="reel-tape">{{ f.duration }} · {{ f.year }}</span>
            <div class="reel-caption">
              <span class="reel-num">{{ pad(i + 1) }}</span>
              <span class="reel-couple">{{ f.couple }}</span>
              <h3 class="reel-title"><em>{{ f.title }}</em></h3>
              <span class="reel-place">{{ f.location }}</span>
            </div>
          </div>
          <p class="reel-excerpt">{{ f.excerpt }}</p>
        </article>
      </div>

      <div class="chapter-cta reveal">
        <span class="cta-rule"></span>
        <a
          class="cta-link is-primary"
          [href]="config.whatsappLink('Hi Gaurav, I want to book your wedding cinematography.')"
          target="_blank"
          rel="noopener"
          data-testid="weddings-cta-book"
        >
          <span>Book Your Wedding</span>
          <span class="cta-arrow" aria-hidden="true">→</span>
        </a>
        <span class="cta-rule"></span>
      </div>
    </section>
  `,
})
export class FilmsComponent implements AfterViewInit {
  readonly config = inject(SiteConfigService);
  @ViewChildren('vid') videos!: QueryList<ElementRef<HTMLVideoElement>>;

  pad(n: number): string { return String(n).padStart(2, '0'); }

  // Pre-wedding films — use the real videos shipped in /public/videos.
  readonly preWeddings: Film[] = [
    {
      id: 'pw1',
      title: 'A Drone Above Love',
      couple: 'Pre-Wedding · 2024',
      location: 'Maharashtra',
      year: '2024',
      duration: '1:26',
      videoSrc: '/videos/Pre-wedding.mp4',
      poster: '',
      excerpt: 'Drone-led, sunlight-soaked — a pre-wedding film that takes its time. Captured with @lone_ranger_91; assisted by @__praj_01.',
    },
    {
      id: 'pw2',
      title: 'The Engagement',
      couple: 'Pri & Pra',
      location: 'India',
      year: '2024',
      duration: '1:12',
      videoSrc: '/videos/Pri-Pra-Engagement.mp4',
      poster: '',
      excerpt: 'The first promise, exchanged in soft evening light — a quiet prelude to the days ahead.',
    },
  ];

  readonly weddings: Film[] = [
    {
      id: 'w1',
      title: 'Two Hearts, One Story',
      couple: 'Sanajan',
      location: 'India',
      year: '2025',
      duration: '0:49',
      videoSrc: '/videos/sanajan-main-video.mp4',
      poster: '',
      excerpt: 'From "just friends" to "forever soulmates." A wedding film stitched from a thousand small glances.',
    },
    {
      id: 'w2',
      title: 'A Perfect Beginning',
      couple: 'Megraj',
      location: 'India',
      year: '2025',
      duration: '1:01',
      videoSrc: '/videos/megraj-wedding-highlight2.mp4',
      poster: '',
      excerpt: 'Every love story is beautiful — but theirs is our favourite. The vows, the laughter, the families becoming one.',
    },
    {
      id: 'w3',
      title: 'Cocktail Night',
      couple: 'The Celebration',
      location: 'India',
      year: '2025',
      duration: '1:04',
      videoSrc: '/videos/Cocktail.mp4',
      poster: '',
      excerpt: 'When the ceremony ends and the celebration begins — champagne, laughter and the first dance of many.',
    },
  ];

  ngAfterViewInit(): void {
    // Cinematic reveal — slide + fade each reel card on scroll. Scoped to films sections only.
    requestAnimationFrame(() => {
      gsap.utils.toArray<HTMLElement>('#pre-wedding .reel-card, #weddings .reel-card').forEach((el) => {
        gsap.from(el, {
          y: 80,
          opacity: 0,
          duration: 1.4,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      });
      gsap.utils.toArray<HTMLElement>('#pre-wedding .reveal, #weddings .reveal').forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
        });
      });
      ScrollTrigger.refresh();

      // Ensure muted autoplay always plays (Safari quirks)
      this.videos.forEach((vRef) => {
        const v = vRef.nativeElement;
        v.muted = true;
        v.play().catch(() => { /* autoplay blocked, poster will stay */ });
      });
    });
  }
}
