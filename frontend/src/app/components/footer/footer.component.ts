import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <footer class="site-footer" data-testid="site-footer">
      <div class="footer-grid">
        <div>
          <h3 class="footer-brand">
            <span>{{ config.brand.nameShort }}</span>
            <em>Clickography</em>
          </h3>
          <p class="footer-tag">{{ config.brand.tagline }}</p>
          <p class="footer-tag-soft">{{ config.brand.subtag }}</p>
        </div>
        <div>
          <span class="footer-label">Reach</span>
          <a [href]="'mailto:' + config.email">{{ config.email }}</a>
          <a [href]="config.whatsappLink()" target="_blank" rel="noopener">{{ config.whatsappDisplay }}</a>
        </div>
        <div>
          <span class="footer-label">Follow</span>
          <a [href]="config.instagramUrl" target="_blank" rel="noopener">Instagram · &#64;{{ config.instagramHandle }}</a>
        </div>
        <div>
          <span class="footer-label">Studio</span>
          <span>{{ config.brand.location }}</span>
        </div>
      </div>
      <div class="footer-base">
        <span>&copy; {{ year }} {{ config.brand.name }} · All films, frames & feelings reserved.</span>
        <span>Crafted in a darkroom.</span>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly config = inject(SiteConfigService);
  readonly year = new Date().getFullYear();
}
