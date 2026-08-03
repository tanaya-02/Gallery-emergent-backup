import { Component, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

interface Testimonial {
  quote: string;
  name: string;
  meta: string;
}

@Component({
  selector: 'app-testimonials',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="chapter is-quote" id="testimonials" data-testid="testimonials-section">
      <header class="chapter-head reveal">
        <span class="chapter-roman">Chapter III</span>
        <h2 class="chapter-title">
          What couples<br><em>tell us.</em>
        </h2>
      </header>

      <div class="quote-stream">
        <figure
          *ngFor="let t of testimonials; let i = index"
          class="pull-quote reveal"
          data-testid="testimonial-card"
        >
          <span class="quote-index">{{ i + 1 }} / {{ testimonials.length }}</span>
          <blockquote class="pull-quote-body">
            <span class="open-mark" aria-hidden="true">&ldquo;</span>
            {{ t.quote }}
            <span class="close-mark" aria-hidden="true">&rdquo;</span>
          </blockquote>
          <figcaption class="pull-quote-author">
            <span class="quote-name">— {{ t.name }}</span>
            <span class="quote-meta">{{ t.meta }}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  `,
})
export class TestimonialsComponent implements AfterViewInit {
  readonly testimonials: Testimonial[] = [
    {
      quote:
        'Gaurav didn\'t shoot our wedding — he authored it. Every glance my mother gave me, every laugh between cousins, lives in the film.',
      name: 'Ishita & Rohan',
      meta: 'Wedding Film · Delhi · 2025',
    },
    {
      quote:
        'We watched our pre-wedding teaser six times the night it dropped. Six. Times. Friends still ask who shot it.',
      name: 'Aanya & Vihaan',
      meta: 'Pre-Wedding Film · Udaipur · 2025',
    },
    {
      quote:
        'Quiet on set, cinema in the cut. Booking him was the smartest decision we made for the wedding — and we\'re grateful.',
      name: 'Sanya & Aryan',
      meta: 'Wedding Film · Mumbai · 2024',
    },
  ];

  ngAfterViewInit(): void {
    requestAnimationFrame(() => {
      gsap.utils.toArray<HTMLElement>('#testimonials .pull-quote, #testimonials .reveal').forEach((el) => {
        gsap.from(el, {
          y: 60,
          opacity: 0,
          duration: 1.4,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 80%', toggleActions: 'play none none reverse' },
        });
      });
      ScrollTrigger.refresh();
    });
  }
}
