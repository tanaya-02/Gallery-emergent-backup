import { Injectable } from '@angular/core';
import { Photo } from '../models/photo.model';

/**
 * Curated photography for the 4 corridor sections.
 * All images are Gaurav Yadav Clickography originals — no Unsplash, no stock.
 *
 * Section mapping (themes the user requested):
 *   S1 + first 3 of S2 → Pre-Wedding Portraits (4 photos from /photos/prewed/)
 *   last of S2 + S3   → Wedding Highlights    (9 photos from /photos/wedding/)
 *   S4                → Couple Portraits      (3 photos from /photos/couple/)
 *
 * Positions, widths, scene IDs and corridor structure are UNCHANGED from the
 * original LensAura corridor — only `url`, `aspect`, `title`, `caption` were
 * updated to match the real photographs.
 */
@Injectable({ providedIn: 'root' })
export class GalleryDataService {
  // Each section advances the camera ~20 z-units. Camera starts at z=5 and travels to z=-90.
  // Photos placed along the corridor on left/right walls + center hero frames.

  readonly photos: Photo[] = [
    // ===== Section 1: Pre-Wedding · Opening Hero =====
    {
      id: 'p1',
      url: '/photos/prewed/pre-1.jpg',
      title: 'Two Hearts, One Story',
      caption: 'Pre-Wedding Portrait · No. I',
      section: 1,
      position: [0, 0.2, -8],
      aspect: 1 / 1,
      width: 7.7,
    },

    // ===== Section 2: Pre-Wedding · Floating Portraits Corridor =====
    {
      id: 'p2',
      url: '/photos/prewed/pre-2.jpg',
      title: 'A Quiet Yes',
      caption: 'Pre-Wedding Portrait · No. II',
      section: 2,
      position: [-4.2, 0.4, -20],
      aspect: 1 / 1,
      width: 4.48,
      rotationY: 0.18,
    },
    {
      id: 'p3',
      url: '/photos/prewed/pre-3.jpg',
      title: 'Hold This Moment',
      caption: 'Pre-Wedding Portrait · No. III',
      section: 2,
      position: [4.4, -0.2, -25],
      aspect: 1 / 1,
      width: 4.2,
      rotationY: -0.2,
    },
    {
      id: 'p4',
      url: '/photos/prewed/pre-4.jpg',
      title: 'Soft Like Sunday',
      caption: 'Pre-Wedding Portrait · No. IV',
      section: 2,
      position: [-4.6, 0.6, -32],
      aspect: 1 / 1,
      width: 4.48,
      rotationY: 0.22,
    },
    {
      id: 'p5',
      url: '/photos/wedding/wed-3.jpg',
      title: 'Veil & Vow',
      caption: 'Wedding Highlight · Bridal Portrait',
      section: 2,
      position: [4.5, 0.1, -38],
      aspect: 854 / 1280,
      width: 4.34,
      rotationY: -0.2,
    },

    // ===== Section 3: Wedding Highlights · Exhibition Room =====
    {
      id: 'p6',
      url: '/photos/wedding/wed-1.jpg',
      title: 'The Procession',
      caption: 'Wedding Highlight · North Wall',
      section: 3,
      position: [-6.5, 1.4, -50],
      aspect: 1280 / 854,
      width: 5.88,
    },
    {
      id: 'p7',
      url: '/photos/wedding/wed-2.jpg',
      title: 'The Mandap',
      caption: 'Wedding Highlight · Center Pillar',
      section: 3,
      position: [0, 0.4, -55],
      aspect: 1280 / 854,
      width: 6.44,
    },
    {
      id: 'p8',
      url: '/photos/wedding/wed-4.jpg',
      title: 'Sindoor',
      caption: 'Wedding Highlight · South Wall',
      section: 3,
      position: [6.5, 1.2, -52],
      aspect: 1280 / 854,
      width: 5.88,
    },
    {
      id: 'p9',
      url: '/photos/wedding/wed-5.jpg',
      title: 'The Embrace',
      caption: 'Wedding Highlight · West Bay',
      section: 3,
      position: [-3.8, -1.2, -60],
      aspect: 1280 / 854,
      width: 5.6,
    },
    {
      id: 'p10',
      url: '/photos/wedding/wed-6.jpg',
      title: 'Saat Phere',
      caption: 'Wedding Highlight · East Bay',
      section: 3,
      position: [3.8, -1.0, -62],
      aspect: 1280 / 854,
      width: 5.6,
    },
    {
      id: 'p11',
      url: '/photos/wedding/wed-7.jpg',
      title: 'Familial',
      caption: 'Wedding Highlight · Mezzanine',
      section: 3,
      position: [-2.2, 2.4, -66],
      aspect: 1280 / 854,
      width: 3.92,
    },
    {
      id: 'p12',
      url: '/photos/wedding/wed-8.jpg',
      title: 'Candlelight',
      caption: 'Wedding Highlight · Mezzanine',
      section: 3,
      position: [2.2, 2.6, -68],
      aspect: 1280 / 854,
      width: 3.92,
    },
    {
      id: 'p13',
      url: '/photos/wedding/wed-9.jpg',
      title: 'The Last Garland',
      caption: 'Wedding Highlight · Salon',
      section: 3,
      position: [0, -2.0, -72],
      aspect: 1280 / 854,
      width: 5.04,
    },

    // ===== Section 4: Couple Portraits · Finale Hero =====
    {
      id: 'p14',
      url: '/photos/couple/couple-1.jpg',
      title: 'A First Light',
      caption: 'Couple Portrait · No. I',
      section: 4,
      position: [-3.0, 0.8, -84],
      aspect: 916 / 1280,
      width: 4.2,
    },
    {
      id: 'p15',
      url: '/photos/couple/couple-2.jpg',
      title: 'Forever, Quietly',
      caption: 'Couple Portrait · Centerpiece',
      section: 4,
      position: [0, 0, -88],
      aspect: 900 / 1280,
      width: 7.56,
    },
    {
      id: 'p16',
      url: '/photos/couple/couple-3.jpg',
      title: 'A Last Light',
      caption: 'Couple Portrait · No. III',
      section: 4,
      position: [3.0, 0.8, -84],
      aspect: 854 / 1280,
      width: 4.2,
    },
  ];

  /** Section anchor metadata for HUD captions */
  readonly sections = [
    {
      id: 1,
      title: 'I · Pre-Wedding Portraits',
      caption: 'A slow opening — the days before the days. Soft light, soft hands.',
    },
    {
      id: 2,
      title: 'II · Pre-Wedding Portraits',
      caption: 'Floating frames between two heartbeats — a quiet pause before the celebration.',
    },
    {
      id: 3,
      title: 'III · Wedding Highlights',
      caption: 'A room of rituals — fire, family, and the moments you only see when no one is watching.',
    },
    {
      id: 4,
      title: 'IV · Couple Portraits',
      caption: 'The strongest light is saved for last. Two people. One frame. Forever.',
    },
  ];
}
