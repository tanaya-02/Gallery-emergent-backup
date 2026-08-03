import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-floating-actions',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="floating-actions" data-testid="floating-actions">
      <a
        class="float-btn float-instagram"
        [href]="config.instagramUrl"
        target="_blank"
        rel="noopener"
        aria-label="Open Instagram profile"
        data-testid="floating-instagram"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
        </svg>
        <span class="float-tooltip">&#64;{{ config.instagramHandle }}</span>
      </a>

      <a
        class="float-btn float-whatsapp"
        [href]="config.whatsappLink('Hi Gaurav, I would like to enquire about a shoot.')"
        target="_blank"
        rel="noopener"
        aria-label="Chat on WhatsApp"
        data-testid="floating-whatsapp"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.05 0C5.5 0 .19 5.31.18 11.86A11.83 11.83 0 0 0 1.78 17.7L0 24l6.45-1.69a11.85 11.85 0 0 0 5.6 1.43h.01c6.55 0 11.86-5.31 11.86-11.86a11.79 11.79 0 0 0-3.4-8.4ZM12.06 21.72h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.83 1 1.02-3.73-.23-.38a9.86 9.86 0 1 1 18.3-5.16 9.85 9.85 0 0 1-9.86 9.86Zm5.41-7.39c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.66.15-.2.3-.76.97-.93 1.17-.17.2-.34.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.34.45-.5.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.66-1.6-.9-2.19-.24-.58-.49-.5-.67-.51l-.57-.01a1.1 1.1 0 0 0-.79.37c-.27.3-1.04 1.01-1.04 2.47s1.06 2.86 1.21 3.06c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.69.25-1.28.17-1.41-.07-.13-.27-.2-.57-.35Z"/>
        </svg>
        <span class="float-tooltip">Chat on WhatsApp</span>
      </a>
    </div>
  `,
})
export class FloatingActionsComponent {
  readonly config = inject(SiteConfigService);
}
