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
    // ============================================================
    // Section 1 · Opening (camera z: 5 → −18)
    //   Beat 1: enormous centered hero to establish scale.
    // ============================================================
    {
      id: 'p1',
      url: '/photos/prewed/pre-1.jpg',
      title: 'Two Hearts, One Story',
      caption: 'Pre-Wedding Portrait · Opening',
      section: 1,
      position: [0, 0.1, -8],
      aspect: 1 / 1,
      width: 8.4,
    },

    // ============================================================
    // Section 2 · Pre-Wedding Corridor (camera z: −18 → −44)
    //   Rhythm: side detail → opposite side detail → wow → detail
    //   The two detail shots frame the camera view before the
    //   next centred WOW image drops in.
    // ============================================================
    {
      id: 'p2',
      url: '/photos/prewed/pre-2.jpg',
      title: 'A Quiet Yes',
      caption: 'Pre-Wedding Portrait · II',
      section: 2,
      position: [-4.4, 0.5, -22],
      aspect: 1 / 1,
      width: 3.8,
      rotationY: 0.22,
    },
    {
      id: 'p3',
      url: '/photos/prewed/pre-3.jpg',
      title: 'Hold This Moment',
      caption: 'Pre-Wedding Portrait · III',
      section: 2,
      position: [4.4, -0.3, -28],
      aspect: 1 / 1,
      width: 3.6,
      rotationY: -0.24,
    },
    {
      id: 'p4',
      url: '/photos/prewed/pre-4.jpg',
      title: 'Soft Like Sunday',
      caption: 'Pre-Wedding Portrait · IV — Wow',
      section: 2,
      position: [0, 0.4, -34],
      aspect: 1 / 1,
      width: 6.6,
    },
    {
      id: 'p5',
      url: '/photos/wedding/wed-3.jpg',
      title: 'Veil & Vow',
      caption: 'Wedding Highlight · Bridal Portrait',
      section: 2,
      position: [4.6, 0.2, -42],
      aspect: 854 / 1280,
      width: 3.9,
      rotationY: -0.24,
    },

    // ============================================================
    // Section 3 · Wedding Exhibition Room (camera z: −44 → −78)
    //   Rhythm: side wall → wow centre → mezzanine → wow centre
    //   Larger scale differences than before so every camera step
    //   frames a clearly dominant hero image.
    // ============================================================
    {
      id: 'p6',
      url: '/photos/wedding/wed-1.jpg',
      title: 'The Procession',
      caption: 'Wedding Highlight · North Wall',
      section: 3,
      position: [-5.4, 0.6, -50],
      aspect: 1280 / 854,
      width: 5.0,
      rotationY: 0.18,
    },
    {
      id: 'p7',
      url: '/photos/wedding/wed-2.jpg',
      title: 'The Mandap',
      caption: 'Wedding Highlight · Wow · Centre Pillar',
      section: 3,
      position: [0, 0.3, -56],
      aspect: 1280 / 854,
      width: 8.2,
    },
    {
      id: 'p8',
      url: '/photos/wedding/wed-4.jpg',
      title: 'Sindoor',
      caption: 'Wedding Highlight · Detail · Right',
      section: 3,
      position: [4.9, 1.4, -60],
      aspect: 1280 / 854,
      width: 3.6,
      rotationY: -0.2,
    },
    {
      id: 'p9',
      url: '/photos/wedding/wed-5.jpg',
      title: 'The Embrace',
      caption: 'Wedding Highlight · Detail · Left',
      section: 3,
      position: [-4.9, -1.2, -62],
      aspect: 1280 / 854,
      width: 3.6,
      rotationY: 0.22,
    },
    {
      id: 'p10',
      url: '/photos/wedding/wed-6.jpg',
      title: 'Saat Phere',
      caption: 'Wedding Highlight · Wow · Centre',
      section: 3,
      position: [0, -0.2, -66],
      aspect: 1280 / 854,
      width: 7.2,
    },
    {
      id: 'p11',
      url: '/photos/wedding/wed-7.jpg',
      title: 'Familial',
      caption: 'Wedding Highlight · Mezzanine · Left',
      section: 3,
      position: [-4.4, 2.1, -70],
      aspect: 1280 / 854,
      width: 3.4,
      rotationY: 0.2,
    },
    {
      id: 'p12',
      url: '/photos/wedding/wed-8.jpg',
      title: 'Candlelight',
      caption: 'Wedding Highlight · Mezzanine · Right',
      section: 3,
      position: [4.4, 2.1, -72],
      aspect: 1280 / 854,
      width: 3.4,
      rotationY: -0.2,
    },
    {
      id: 'p13',
      url: '/photos/wedding/wed-9.jpg',
      title: 'The Last Garland',
      caption: 'Wedding Highlight · Wow · Salon',
      section: 3,
      position: [0, -0.4, -78],
      aspect: 1280 / 854,
      width: 6.4,
    },

    // ============================================================
    // Section 4 · Finale (camera z: −78 → −95)
    //   Framing left + right stand slightly back so the massive
    //   centrepiece portrait dominates the very last camera frame.
    // ============================================================
    {
      id: 'p14',
      url: '/photos/couple/couple-1.jpg',
      title: 'A First Light',
      caption: 'Couple Portrait · I',
      section: 4,
      position: [-4.6, 0.7, -85],
      aspect: 916 / 1280,
      width: 3.6,
      rotationY: 0.24,
    },
    {
      id: 'p15',
      url: '/photos/couple/couple-2.jpg',
      title: 'Forever, Quietly',
      caption: 'Couple Portrait · Wow · Centrepiece',
      section: 4,
      position: [0, 0.1, -90],
      aspect: 900 / 1280,
      width: 8.2,
    },
    {
      id: 'p16',
      url: '/photos/couple/couple-3.jpg',
      title: 'A Last Light',
      caption: 'Couple Portrait · III',
      section: 4,
      position: [4.6, 0.7, -85],
      aspect: 854 / 1280,
      width: 3.6,
      rotationY: -0.24,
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
