import { Component, inject, signal, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SiteConfigService } from '../../services/site-config.service';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="chapter is-letter" id="contact" data-testid="contact-section">
      <div class="letter-aurora" aria-hidden="true"></div>

      <header class="chapter-head reveal">
        <span class="chapter-roman">Chapter IV</span>
        <h2 class="chapter-title">
          Tell me about<br><em>your love story.</em>
        </h2>
        <p class="chapter-lede">
          A few details below — your message arrives directly on my WhatsApp.
          I reply personally within a few hours, usually with a few questions of my own.
        </p>
      </header>

      <form
        class="letter-form"
        (ngSubmit)="submit()"
        novalidate
        data-testid="booking-form"
      >
        <div class="letter-row">
          <label class="letter-field reveal">
            <span class="field-label">01 · Your name</span>
            <input
              type="text"
              name="name"
              [(ngModel)]="form.name"
              required
              placeholder="—"
              data-testid="form-name"
              autocomplete="name"
            />
          </label>
          <label class="letter-field reveal">
            <span class="field-label">02 · Phone</span>
            <input
              type="tel"
              name="phone"
              [(ngModel)]="form.phone"
              required
              placeholder="+91 —"
              data-testid="form-phone"
              autocomplete="tel"
            />
          </label>
        </div>

        <div class="letter-row">
          <label class="letter-field reveal">
            <span class="field-label">03 · Email</span>
            <input
              type="email"
              name="email"
              [(ngModel)]="form.email"
              required
              placeholder="—"
              data-testid="form-email"
              autocomplete="email"
            />
          </label>
          <label class="letter-field reveal">
            <span class="field-label">04 · The occasion</span>
            <select
              name="event"
              [(ngModel)]="form.event"
              required
              data-testid="form-event"
            >
              <option value="" disabled>—</option>
              <option>Pre-Wedding Shoot</option>
              <option>Wedding (Full Day)</option>
              <option>Wedding (Multi-Day)</option>
              <option>Engagement / Roka</option>
              <option>Cinematic Film Only</option>
              <option>Something else</option>
            </select>
          </label>
        </div>

        <label class="letter-field is-wide reveal">
          <span class="field-label">05 · Tell me a little about it</span>
          <textarea
            name="message"
            [(ngModel)]="form.message"
            rows="3"
            placeholder="Dates, venues, the vibe you want… anything that helps me imagine the film."
            data-testid="form-message"
          ></textarea>
        </label>

        <div class="letter-actions reveal">
          <button
            type="submit"
            class="cta-link is-primary letter-submit"
            [disabled]="!isValid()"
            data-testid="form-submit"
          >
            <span>Send via WhatsApp</span>
            <span class="cta-arrow" aria-hidden="true">→</span>
          </button>

          <a
            class="cta-link letter-alt"
            [href]="config.whatsappLink('Hi Gaurav, I would like to chat about my event.')"
            target="_blank"
            rel="noopener"
            data-testid="contact-cta-whatsapp"
          >
            Or message me directly
          </a>
        </div>

        <p class="letter-hint" *ngIf="!sent()">
          By sending you agree your message opens in WhatsApp, addressed to me.
        </p>
        <p class="letter-hint is-sent" *ngIf="sent()" data-testid="form-sent-confirmation">
          Opening WhatsApp — your details are pre-filled. Talk soon. ✦
        </p>
      </form>

      <!-- Signature card with all real contact details, inline editorial style -->
      <aside class="signature reveal">
        <div class="signature-row">
          <span class="sig-label">WhatsApp</span>
          <a
            class="sig-value"
            [href]="config.whatsappLink('Hi Gaurav, I would like to enquire about a shoot.')"
            target="_blank"
            rel="noopener"
            data-testid="contact-whatsapp-link"
          >
            {{ config.whatsappDisplay }}
          </a>
        </div>
        <div class="signature-row">
          <span class="sig-label">Email</span>
          <a class="sig-value" [href]="'mailto:' + config.email" data-testid="contact-email-link">
            {{ config.email }}
          </a>
        </div>
        <div class="signature-row">
          <span class="sig-label">Instagram</span>
          <a class="sig-value" [href]="config.instagramUrl" target="_blank" rel="noopener" data-testid="contact-instagram-link">
            &#64;{{ config.instagramHandle }}
          </a>
        </div>
        <div class="signature-row">
          <span class="sig-label">Studio</span>
          <span class="sig-value">{{ config.brand.location }}</span>
        </div>
      </aside>
    </section>
  `,
})
export class ContactComponent implements AfterViewInit {
  readonly config = inject(SiteConfigService);
  readonly sent = signal(false);

  form = {
    name: '',
    phone: '',
    email: '',
    event: '',
    message: '',
  };

  isValid(): boolean {
    return !!(this.form.name.trim() && this.form.phone.trim() && this.form.email.trim() && this.form.event);
  }

  submit(): void {
    if (!this.isValid()) return;
    const lines = [
      `Hi Gaurav, I'd like to enquire about ${this.form.event}.`,
      '',
      `Name: ${this.form.name}`,
      `Phone: ${this.form.phone}`,
      `Email: ${this.form.email}`,
      this.form.message ? `Details: ${this.form.message}` : '',
    ].filter(Boolean).join('\n');
    const url = this.config.whatsappLink(lines);
    this.sent.set(true);
    window.open(url, '_blank', 'noopener');
  }

  ngAfterViewInit(): void {
    requestAnimationFrame(() => {
      gsap.utils.toArray<HTMLElement>('#contact .reveal').forEach((el) => {
        gsap.from(el, {
          y: 30,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' },
        });
      });
      ScrollTrigger.refresh();
    });
  }
}
