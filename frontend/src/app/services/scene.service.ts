import { Injectable, signal } from '@angular/core';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GalleryDataService } from './gallery-data.service';
import { Photo } from '../models/photo.model';

gsap.registerPlugin(ScrollTrigger);

// Subtle film grain + vignette shader applied as the final post pass.
const FilmGrainShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uGrain: { value: 0.07 },
    uVignette: { value: 0.85 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    varying vec2 vUv;
    float rand(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      // film grain
      float g = (rand(vUv * (uTime * 60.0 + 1.0)) - 0.5) * uGrain;
      col.rgb += g;
      // vignette
      vec2 p = vUv - 0.5;
      float v = smoothstep(0.85, 0.25, length(p) * uVignette);
      col.rgb *= v;
      // soft warm tint in shadows
      col.rgb = mix(col.rgb, col.rgb * vec3(1.05, 0.97, 0.88), 0.18);
      gl_FragColor = col;
    }
  `,
};

interface PhotoMesh {
  photo: Photo;
  group: THREE.Group;
  plane: THREE.Mesh;
  frame: THREE.Mesh;
  spot: THREE.SpotLight;
  spotTarget: THREE.Object3D;
  baseY: number;
  baseRotY: number;
  inView: boolean;
}

@Injectable({ providedIn: 'root' })
export class SceneService {
  readonly loadingProgress = signal(0);
  readonly currentSection = signal(1);
  readonly isReady = signal(false);
  readonly canvasOpacity = signal(0);

  private renderer!: THREE.WebGLRenderer;
  private composer!: EffectComposer;
  private grainPass!: ShaderPass;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();

  private photoMeshes: PhotoMesh[] = [];
  private dust!: THREE.Points;
  private beams: THREE.Mesh[] = [];

  private cameraPath = { z: 5, x: 0, y: 0 };
  private targetParallax = { x: 0, y: 0 };
  private currentParallax = { x: 0, y: 0 };

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-10, -10);
  private hoverPhoto: PhotoMesh | null = null;

  private rafId: number | null = null;
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private resizeHandler = () => this.onResize();

  private onPhotoClick: (photo: Photo) => void = () => {};
  private onHoverChange: (hovering: boolean) => void = () => {};

  constructor(private data: GalleryDataService) {}

  init(canvas: HTMLCanvasElement, container: HTMLElement): void {
    this.canvas = canvas;
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#020202');
    this.scene.fog = new THREE.FogExp2('#020202', 0.022);

    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
    this.camera.position.set(0, 0, 5);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // Dropped from 1.45 → 1.05: prevents the highlight-blowout / white-fog look
    // that was washing out the photographs. Photos are `toneMapped:false` so
    // their color is unaffected; only the darker gallery environment cools down.
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // ---- Postprocessing: Render -> Bloom -> Grain/Vignette -> Output
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const bypass = new URLSearchParams(window.location.search).has('nopp');
    if (!bypass) {
      // strength 0.55 → 0.28, radius 0.45 → 0.35, threshold 0.32 → 0.78.
      // Now only genuinely bright specular highlights bloom (spotlight cones,
      // candles) — photographs no longer wear a white halo.
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.28, 0.35, 0.78,
      );
      this.composer.addPass(bloom);

      this.grainPass = new ShaderPass(FilmGrainShader);
      // Slightly deeper vignette so photographs read as the brightest object
      // in the frame; grain unchanged.
      this.grainPass.uniforms['uVignette'].value = 1.05;
      this.composer.addPass(this.grainPass);
    } else {
      // No-op grain pass to keep the render-loop typed safely.
      this.grainPass = new ShaderPass(FilmGrainShader);
    }

    this.composer.addPass(new OutputPass());

    this.buildEnvironment();
    this.buildPhotos();
    this.buildDust();
    this.buildVolumetricBeams();
    this.setupScrollAnimation();
    this.setupInput();

    window.addEventListener('resize', this.resizeHandler);
    this.start();

    // Debug hook — inspection only, no logic depends on this.
    // Exposes minimal scene state so QA scripts can verify texture load
    // + camera position without touching internal Angular signals.
    (window as unknown as Record<string, unknown>)['__gallery'] = {
      getState: () => ({
        camera: {
          x: this.camera.position.x,
          y: this.camera.position.y,
          z: this.camera.position.z,
        },
        photos: this.photoMeshes.map((m) => ({
          id: m.photo.id,
          hasMap: !!(m.plane.material as THREE.MeshBasicMaterial).map,
          textureImage:
            (m.plane.material as THREE.MeshBasicMaterial).map
              ? {
                  w: ((m.plane.material as THREE.MeshBasicMaterial).map as THREE.Texture).image?.width ?? 0,
                  h: ((m.plane.material as THREE.MeshBasicMaterial).map as THREE.Texture).image?.height ?? 0,
                }
              : null,
          color: ((m.plane.material as THREE.MeshBasicMaterial).color as THREE.Color).getHexString(),
          visible: m.plane.visible,
          opacity: (m.plane.material as THREE.MeshBasicMaterial).opacity,
          z: m.photo.position[2],
        })),
      }),
    };
  }

  setPhotoClickHandler(fn: (photo: Photo) => void) { this.onPhotoClick = fn; }
  setHoverHandler(fn: (h: boolean) => void) { this.onHoverChange = fn; }

  /* ============================================
   *  Environment — floor, ambient, key spotlights
   * ============================================ */
  private buildEnvironment(): void {
    // Very low ambient — keeps the room mysterious. Halved (0.28 → 0.12) so
    // the room feels like a lit museum, not a washed-out lightbox.
    const ambient = new THREE.AmbientLight('#1a1410', 0.12);
    this.scene.add(ambient);

    // Deeper warm haze — density unchanged (already near-black FogExp2), but
    // the base color is confirmed near-pure black so distant photos vanish
    // into the corridor's throat instead of into fog-white.
    this.scene.fog = new THREE.FogExp2('#020202', 0.02);

    // Overhead "exhibition" spotlights along the corridor for mood — dimmed
    // 0.6 → 0.32 so no single warm halo reads as "white glow" over photos.
    const moodPositions: [number, number, number][] = [
      [0, 4, -8], [-3, 4, -25], [3, 4, -42], [0, 4, -58], [-3, 4, -75], [3, 4, -90],
    ];
    moodPositions.forEach(([x, y, z], i) => {
      const sp = new THREE.SpotLight('#ffd2a3', 0.32, 22, 0.55, 0.95, 2);
      sp.position.set(x, y, z);
      const t = new THREE.Object3D(); t.position.set(x, -3, z); this.scene.add(t);
      sp.target = t;
      this.scene.add(sp);
    });

    // Reflective marble-like floor (subtle) — darker to remove floor glow.
    const floorGeo = new THREE.PlaneGeometry(80, 250);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#050403',
      roughness: 0.6,
      metalness: 0.2,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.2;
    floor.position.z = -50;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Ceiling (very dim) to bound the scene
    const ceiling = new THREE.Mesh(
      floorGeo,
      new THREE.MeshBasicMaterial({ color: '#000000' })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 5.5;
    ceiling.position.z = -50;
    this.scene.add(ceiling);

    // Distant rim light at the finale to suggest a horizon (dimmed 0.8 → 0.45)
    const rim = new THREE.PointLight('#ffd6aa', 0.45, 40, 1.6);
    rim.position.set(0, 1.2, -95);
    this.scene.add(rim);
  }

  /* ============================================
   *  Photos
   * ============================================ */
  private buildPhotos(): void {
    // Shared LoadingManager so we can accurately gate "all textures ready".
    const manager = new THREE.LoadingManager();
    const loader = new THREE.TextureLoader(manager);
    loader.setCrossOrigin('anonymous');
    const photos = this.data.photos;
    const total = photos.length;
    let loaded = 0;

    photos.forEach((photo) => {
      const group = new THREE.Group();
      group.position.set(...photo.position);
      group.rotation.y = photo.rotationY ?? 0;

      const h = photo.width / photo.aspect;
      // Frame (thin warm-brass border behind plane) — kept always visible.
      const frameGeo = new THREE.BoxGeometry(photo.width + 0.18, h + 0.18, 0.05);
      const frameMat = new THREE.MeshStandardMaterial({
        color: '#12100e',
        roughness: 0.45,
        metalness: 0.75,
        emissive: '#000000',
        emissiveIntensity: 0,
      });
      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.z = -0.03;
      frame.castShadow = true;
      frame.receiveShadow = true;
      group.add(frame);

      // Plane (image) — ALWAYS visible, ALWAYS opaque, so scroll reveal is
      // deterministic. We fix the "white while loading" bug by starting the
      // plane's color at the scene's near-black tone. Because this is a
      // MeshBasicMaterial with `map = null` initially, THREE renders the flat
      // material color; #0a0807 is indistinguishable from the corridor bg,
      // so the viewer sees a dark rectangle (i.e. nothing) instead of a
      // white rectangle while the JPG downloads. The moment the texture is
      // decoded we swap `color` back to #ffffff and assign `map = tex`, and
      // the photograph appears at full brightness. No opacity animation, no
      // visibility gating — nothing that could leave a photo invisible.
      const planeGeo = new THREE.PlaneGeometry(photo.width, h);
      const planeMat = new THREE.MeshBasicMaterial({
        color: '#0a0807',
        transparent: false,
        opacity: 1,
        fog: false,
        toneMapped: false,
      });
      const plane = new THREE.Mesh(planeGeo, planeMat);
      plane.userData['photoId'] = photo.id;
      group.add(plane);

      // Dedicated warm spotlight per photo for that gallery glow.
      const spot = new THREE.SpotLight('#ffd6aa', 0, 14, 0.5, 0.85, 1.5);
      spot.position.set(photo.position[0] * 0.4, photo.position[1] + 3.2, photo.position[2] + 1.6);
      const target = new THREE.Object3D();
      target.position.copy(group.position);
      this.scene.add(target);
      spot.target = target;
      spot.castShadow = true;
      spot.shadow.mapSize.set(512, 512);
      this.scene.add(spot);

      // Faint reflection — duplicate plane below floor with mirrored geometry.
      const refl = new THREE.Mesh(
        planeGeo.clone(),
        new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.14 })
      );
      refl.position.set(photo.position[0], -3.2 - (h / 2) + 0.01, photo.position[2]);
      refl.rotation.x = -Math.PI / 2;
      refl.userData['ignoreClick'] = true;
      this.scene.add(refl);

      // Start group at final scale — no scale-in pop.  The previous version
      // scaled from 0.92 → 1 on scroll approach; that revealed the white
      // plane during scale-up. Now the group is always at full scale, so
      // the "scroll → photo appears" path is: as camera nears, spotlight
      // ramps up and the dark plane is naturally lit into view once its
      // texture map is assigned. Fully deterministic — no animation
      // gating.
      group.scale.setScalar(1);

      this.scene.add(group);

      const meshEntry: PhotoMesh = {
        photo,
        group,
        plane,
        frame,
        spot,
        spotTarget: target,
        baseY: photo.position[1],
        baseRotY: photo.rotationY ?? 0,
        inView: false,
      };
      this.photoMeshes.push(meshEntry);

      // Kick off texture load immediately — all 16 photos start downloading
      // in parallel the moment `init()` runs (which is well before the
      // visitor scrolls into the gallery corridor). Combined with the
      // <link rel="preload"> tags in index.html, the browser is likely to
      // have the JPG in its HTTP cache by the time the TextureLoader asks
      // for it, making decode near-instant.
      loader.load(
        photo.url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          planeMat.map = tex;
          // Reset color multiplier from the dark placeholder to pure white
          // so the texture is rendered at its full color. `.set()` mutates
          // the existing THREE.Color object so uniform updates fire cleanly
          // (assigning a new Color object works too, but `.set()` is the
          // three.js canonical pattern and avoids any GC pressure).
          planeMat.color.set('#ffffff');
          planeMat.needsUpdate = true;
          loaded += 1;
          this.loadingProgress.set(Math.round((loaded / total) * 100));
          if (loaded === total) {
            this.isReady.set(true);
          }
        },
        undefined,
        (err) => {
          console.warn('[Gallery] FAILED', photo.id, photo.url, err);
          loaded += 1;
          this.loadingProgress.set(Math.round((loaded / total) * 100));
          if (loaded === total) this.isReady.set(true);
        }
      );
    });
  }

  /* ============================================
   *  Dust particles
   * ============================================ */
  private buildDust(): void {
    const count = 900;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = -Math.random() * 100;
      speeds[i] = 0.02 + Math.random() * 0.06;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));

    // Dust dimmed from 0.55 → 0.22 so it reads as haze, not a bright veil.
    const mat = new THREE.PointsMaterial({
      color: '#e8c39e',
      size: 0.04,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.dust = new THREE.Points(geo, mat);
    this.scene.add(this.dust);
  }

  /* ============================================
   *  Volumetric beams (faked with cone meshes)
   * ============================================ */
  private buildVolumetricBeams(): void {
    const beamGeo = new THREE.ConeGeometry(1.6, 6, 32, 1, true);
    // Beam opacity dropped 0.06 → 0.02 so beams are subtle light-shafts, not
    // a bright white overlay above the photographs.
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#ffd6aa',
      transparent: true,
      opacity: 0.02,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const positions: [number, number, number][] = [
      [-2.5, 3.4, -8],
      [2.6, 3.4, -22],
      [-3.2, 3.4, -38],
      [3.0, 3.4, -55],
      [-2.0, 3.4, -72],
      [2.4, 3.4, -88],
    ];
    positions.forEach(p => {
      const beam = new THREE.Mesh(beamGeo, beamMat.clone());
      beam.position.set(...p);
      beam.rotation.x = Math.PI;
      this.beams.push(beam);
      this.scene.add(beam);
    });
  }

  /* ============================================
   *  Scroll animation
   * ============================================ */
  private setupScrollAnimation(): void {
    // Camera travels from z=5 -> z=-95 over the gallery stage's scroll length.
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.scroll-spacer',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2,
        onUpdate: (self) => {
          const p = self.progress;
          let section = 1;
          if (p > 0.75) section = 4;
          else if (p > 0.45) section = 3;
          else if (p > 0.20) section = 2;
          this.currentSection.set(section);
        },
      },
    });

    tl.to(this.cameraPath, { z: -95, ease: 'none', duration: 1 }, 0);
    tl.to(this.cameraPath, {
      x: 0,
      keyframes: [
        { x: 0 }, { x: 0.4 }, { x: -0.6 }, { x: 0.5 }, { x: 0 },
      ],
      ease: 'sine.inOut',
      duration: 1,
    }, 0);
    tl.to(this.cameraPath, {
      y: 0,
      keyframes: [
        { y: 0 }, { y: 0.2 }, { y: -0.1 }, { y: 0.3 }, { y: 0.1 },
      ],
      ease: 'sine.inOut',
      duration: 1,
    }, 0);

    // Canvas opacity fade — visible only when the gallery stage is on screen.
    ScrollTrigger.create({
      trigger: '.gallery-stage',
      start: 'top bottom', // when top of stage hits bottom of viewport
      end: 'bottom top',   // when bottom of stage hits top of viewport
      onUpdate: (self) => {
        const p = self.progress;
        // Ease in from 0->1 over first 18%, hold at 1, fade out over last 18%.
        let o = 1;
        if (p < 0.18) o = p / 0.18;
        else if (p > 0.82) o = (1 - p) / 0.18;
        this.canvasOpacity.set(Math.max(0, Math.min(1, o)));
      },
    });
  }

  /* ============================================
   *  Input — mouse parallax + click
   * ============================================ */
  private setupInput(): void {
    window.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      this.targetParallax.x = nx;
      this.targetParallax.y = ny;
      this.pointer.x = nx;
      this.pointer.y = ny;
    });

    window.addEventListener('click', (e) => {
      // Ignore clicks on HUD elements (they have pointer-events:auto and stop propagation if needed)
      if ((e.target as HTMLElement).closest('.hud, .lightbox, .loading-screen')) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
      const planes = this.photoMeshes.map(p => p.plane);
      const hits = this.raycaster.intersectObjects(planes, false);
      if (hits.length > 0) {
        const photoId = hits[0].object.userData['photoId'] as string;
        const photo = this.data.photos.find(p => p.id === photoId);
        if (photo) this.onPhotoClick(photo);
      }
    });
  }

  private updateHover(): void {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const planes = this.photoMeshes.map(p => p.plane);
    const hits = this.raycaster.intersectObjects(planes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData['photoId'];
      const found = this.photoMeshes.find(p => p.photo.id === id) ?? null;
      if (this.hoverPhoto !== found) {
        this.hoverPhoto = found;
        this.onHoverChange(true);
      }
    } else if (this.hoverPhoto) {
      this.hoverPhoto = null;
      this.onHoverChange(false);
    }
  }

  /* ============================================
   *  Render loop
   * ============================================ */
  private start(): void {
    const animate = () => {
      this.rafId = requestAnimationFrame(animate);
      const t = this.clock.getElapsedTime();

      // Parallax — lerp camera offset toward target
      this.currentParallax.x += (this.targetParallax.x - this.currentParallax.x) * 0.04;
      this.currentParallax.y += (this.targetParallax.y - this.currentParallax.y) * 0.04;

      // Camera position composed of scroll-driven path + parallax offset
      this.camera.position.set(
        this.cameraPath.x + this.currentParallax.x * 0.7,
        this.cameraPath.y + this.currentParallax.y * 0.4,
        this.cameraPath.z
      );

      // Subtle look-ahead — always look forward but tilted by parallax
      const lookZ = this.cameraPath.z - 8;
      this.camera.lookAt(
        this.currentParallax.x * 0.4,
        this.currentParallax.y * 0.25,
        lookZ
      );

      // Update each photo: floating motion, proximity reveal, spotlight intensity
      const camZ = this.camera.position.z;
      this.photoMeshes.forEach((m, i) => {
        const dz = m.photo.position[2] - camZ;
        const distance = Math.abs(dz);
        // Proximity factor 0 (far) -> 1 (close)
        const proximity = THREE.MathUtils.clamp(1 - distance / 20, 0, 1);

        // Spotlight ramp — keep a soft minimum baseline so photos never go fully dark
        const targetSpot = 0.55 + 2.0 * proximity * proximity;
        m.spot.intensity += (targetSpot - m.spot.intensity) * 0.08;

        // Floating idle motion
        m.group.position.y = m.baseY + Math.sin(t * 0.4 + i * 0.7) * 0.06;
        m.group.rotation.y = m.baseRotY + Math.sin(t * 0.25 + i) * 0.012;

        // Entrance is now handled by the plane-material opacity fade in the
        // texture-load callback (see buildPhotos). We no longer scale-in the
        // group here — that used to reveal a WHITE plane while scaling up.
        // Instead we just mark inView for HUD/audio side effects.
        if (!m.inView && distance < 60) {
          m.inView = true;
        }
      });

      // Dust drift
      if (this.dust) {
        const pos = this.dust.geometry.getAttribute('position') as THREE.BufferAttribute;
        const spd = this.dust.geometry.getAttribute('speed') as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i);
          y += spd.getX(i) * 0.01;
          if (y > 5) y = -5;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
        this.dust.rotation.y = t * 0.005;
      }

      // Beam shimmer — kept very subtle so beams read as dust-lit shafts,
      // not as bright white overlays.
      this.beams.forEach((b, i) => {
        const m = b.material as THREE.MeshBasicMaterial;
        m.opacity = 0.018 + Math.sin(t * 0.6 + i) * 0.008;
      });

      this.updateHover();
      if (this.grainPass) this.grainPass.uniforms['uTime'].value = t;
      this.composer.render();
    };
    animate();
  }

  /* ============================================
   *  Focus camera onto a photo (used on click)
   * ============================================ */
  focusOnPhoto(photo: Photo): void {
    // Camera focus reserved for future cinematic transitions — lightbox handles fullscreen now.
    return;
  }

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.composer) this.composer.setSize(window.innerWidth, window.innerHeight);
  }

  dispose(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resizeHandler);
    ScrollTrigger.killAll();
    this.renderer?.dispose();
  }
}
