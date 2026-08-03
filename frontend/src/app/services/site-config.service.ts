import { Injectable } from '@angular/core';

/**
 * Centralized brand / contact / social configuration.
 * Swap these placeholders with real values when available.
 */
@Injectable({ providedIn: 'root' })
export class SiteConfigService {
  readonly brand = {
    name: 'Gaurav Yadav Clickography',
    nameShort: 'Gaurav Yadav',
    initials: 'GY',
    tagline: 'Indian Wedding Cinematography',
    subtag: 'Pre-Weddings · Weddings · Films',
    location: 'India · Available Worldwide',
  };

  // Real WhatsApp number for Gaurav Yadav Clickography
  readonly whatsappNumber = '917715962422';
  readonly whatsappDisplay = '+91 77159 62422';

  // Real Instagram
  readonly instagramHandle = '_.gaurav_yadav._';
  readonly instagramUrl = 'https://www.instagram.com/_.gaurav_yadav._?igsh=MXEwYjh4ZmN4NDZ2Nw==';

  // Real email
  readonly email = 'gauravyadav7715@gmail.com';

  // Cinematic hero background — short landscape reel that loops.
  readonly heroVideoUrl = '/videos/sea-side-main.mp4';
  // Poster (first-frame still) shown until the video decodes.
  // Empty string means the browser shows the first decoded frame instead of a broken JPG.
  readonly heroPosterUrl = '';

  /** Open WhatsApp with an optional pre-filled message. */
  whatsappLink(message?: string): string {
    const base = `https://wa.me/${this.whatsappNumber}`;
    return message ? `${base}?text=${encodeURIComponent(message)}` : base;
  }
}
