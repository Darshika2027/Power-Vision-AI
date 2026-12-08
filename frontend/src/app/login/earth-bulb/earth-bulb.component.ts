import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject
} from '@angular/core';

type Poly = number[][];

/* Rough continent outlines [lon, lat] */
const LAND: Poly[] = [
  [[-168,66],[-156,71],[-140,70],[-125,70],[-110,73],[-95,72],[-85,70],[-90,65],[-94,60],[-92,57],[-82,55],[-80,51],[-79,56],[-77,62],[-72,62],[-65,60],[-61,56],[-56,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25],[-83,29],[-90,30],[-97,27],[-97,21],[-90,21],[-87,21],[-88,16],[-83,10],[-79,9],[-83,8],[-86,12],[-92,15],[-105,20],[-112,29],[-115,32],[-118,34],[-124,40],[-124,48],[-130,55],[-138,59],[-150,60],[-158,57],[-165,60],[-166,64]],
  [[-80,73],[-62,67],[-65,62],[-75,64],[-90,70]],
  [[-73,78],[-60,82],[-30,83],[-18,77],[-20,70],[-30,68],[-42,60],[-50,64],[-55,70],[-68,76]],
  [[-80,9],[-72,12],[-62,10],[-52,5],[-50,0],[-35,-5],[-39,-14],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-41],[-66,-47],[-69,-52],[-68,-55],[-73,-52],[-75,-46],[-73,-37],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0],[-78,5]],
  [[-9,37],[-9,43],[-2,44],[-4,48],[2,51],[8,54],[10,55],[14,54],[20,55],[24,58],[28,60],[32,64],[40,66],[44,68],[60,70],[70,73],[80,73],[100,77],[112,74],[130,72],[142,72],[160,70],[170,69],[180,66],[172,62],[163,60],[156,51],[150,59],[142,59],[138,54],[141,48],[135,43],[130,42],[129,36],[126,35],[125,39],[121,40],[122,37],[119,35],[122,30],[120,26],[116,23],[110,21],[108,21],[106,18],[109,12],[105,9],[103,11],[100,13],[100,8],[103,2],[101,3],[98,8],[98,16],[94,17],[92,22],[88,22],[86,20],[80,15],[80,10],[77,8],[73,17],[72,21],[67,25],[62,25],[57,26],[56,27],[52,28],[48,30],[50,26],[56,24],[59,22],[55,17],[44,13],[43,16],[39,22],[35,28],[34,31],[36,36],[30,36],[27,37],[26,40],[29,41],[24,40],[23,37],[21,40],[19,42],[15,45],[12,44],[16,41],[16,38],[12,41],[9,44],[3,43],[-1,38],[-6,36]],
  [[5,59],[5,62],[14,68],[25,71],[30,70],[28,66],[24,65],[22,60],[18,59],[17,56],[13,55],[11,59]],
  [[-17,21],[-17,15],[-13,9],[-8,5],[-2,5],[5,6],[9,4],[9,-1],[12,-6],[14,-12],[12,-18],[15,-27],[18,-34],[26,-34],[32,-28],[35,-24],[40,-15],[40,-10],[39,-5],[44,2],[51,11],[43,12],[38,18],[35,28],[32,31],[25,32],[20,31],[11,33],[10,37],[0,36],[-6,36],[-10,30],[-14,26]],
  [[114,-22],[122,-18],[130,-12],[137,-12],[136,-15],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[135,-34],[130,-32],[115,-34],[113,-26]],
  [[109,2],[117,7],[119,1],[116,-4],[110,-3]],
  [[95,5],[104,-2],[106,-6],[101,-3]],
  [[131,-1],[141,-3],[150,-10],[141,-9]],
  [[130,31],[136,34],[141,38],[142,45],[140,41],[135,35]],
  [[-5,50],[1,51],[-2,56],[-5,58],[-6,56],[-3,54]],
  [[44,-24],[47,-25],[50,-15],[48,-13],[44,-17]],
  [[80,6],[82,7.5],[80.5,9.8],[79.8,8]]
];

function inPoly(poly: Poly, lon: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if ((yi > lat) !== (yj > lat) &&
        lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function isLand(lon: number, lat: number): boolean {
  if (lat < -70) return true;
  return LAND.some(poly => inPoly(poly, lon, lat));
}

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (x: number): number =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

@Component({
  selector: 'app-earth-bulb',
  standalone: true,
  template: `<canvas #stage role="img"
    aria-label="A rotating Earth that turns into a glowing light bulb"></canvas>`,
  styles: [`
    :host { display: block; width: 100%; max-width: 560px; }
    canvas { display: block; width: 100%; height: clamp(240px, 40vh, 380px); }
  `]
})
export class EarthBulbComponent implements AfterViewInit, OnDestroy {
  @ViewChild('stage', { static: true })
  private readonly stageRef!: ElementRef<HTMLCanvasElement>;

  private readonly zone = inject(NgZone);

  private readonly N = 2600;
  private readonly GOLDEN = 2.39996;
  private readonly CYCLE = 12;

  private readonly gx = new Float32Array(this.N);
  private readonly gy = new Float32Array(this.N);
  private readonly gz = new Float32Array(this.N);
  private readonly bx = new Float32Array(this.N);
  private readonly by = new Float32Array(this.N);
  private readonly bz = new Float32Array(this.N);
  private readonly jx = new Float32Array(this.N);
  private readonly jy = new Float32Array(this.N);
  private readonly jz = new Float32Array(this.N);
  private readonly isFilament = new Uint8Array(this.N);
  private readonly isLandPt = new Uint8Array(this.N);

  private ctx!: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private raf = 0;
  private reduceMotion = false;

  private readonly onResize = (): void => this.resize();

  ngAfterViewInit(): void {
    const canvas = this.stageRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    this.ctx = ctx;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    this.buildPoints();
    this.resize();
    window.addEventListener('resize', this.onResize);

    this.zone.runOutsideAngular(() => {
      this.raf = requestAnimationFrame(this.frame);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
  }

  private resize(): void {
    const canvas = this.stageRef.nativeElement;
    this.w = canvas.clientWidth;
    this.h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(this.w * this.dpr));
    canvas.height = Math.max(1, Math.floor(this.h * this.dpr));
  }

  private buildPoints(): void {
    const N = this.N;
    const G = this.GOLDEN;
    let seed = 7;
    const rnd = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    const nGlass = Math.floor(N * 0.6);
    const nNeck = Math.floor(N * 0.14);
    const nBase = Math.floor(N * 0.17);

    for (let i = 0; i < N; i++) {
      /* Earth: fibonacci sphere (x = sin lon, z = cos lon, so east is right) */
      const y = 1 - (2 * (i + 0.5)) / N;
      const r = Math.sqrt(1 - y * y);
      const th = i * G;
      const x0 = Math.sin(th) * r;
      const z0 = Math.cos(th) * r;
      this.gx[i] = x0;
      this.gy[i] = y;
      this.gz[i] = z0;
      this.isLandPt[i] = isLand(
        Math.atan2(x0, z0) * 57.2958,
        Math.asin(y) * 57.2958
      ) ? 1 : 0;

      /* Bulb: glass, neck, screw base, filament */
      let x2: number, y2: number, z2: number;
      if (i < nGlass) {
        const t = (i + 0.5) / nGlass;
        const u = 1 - 1.62 * t;
        const rr = Math.sqrt(1 - u * u);
        const a = i * G;
        x2 = 0.82 * rr * Math.cos(a);
        y2 = 0.18 + 0.82 * u;
        z2 = 0.82 * rr * Math.sin(a);
      } else if (i < nGlass + nNeck) {
        const t = (i - nGlass + 0.5) / nNeck;
        const rad = 0.36 + 0.28 * Math.pow(1 - t, 2);
        const a = i * G;
        x2 = rad * Math.cos(a);
        y2 = -0.33 - 0.42 * t;
        z2 = rad * Math.sin(a);
      } else if (i < nGlass + nNeck + nBase) {
        const t = (i - nGlass - nNeck + 0.5) / nBase;
        const a = i * G;
        const rad = 0.36 + 0.045 * Math.sin(t * 34);
        x2 = rad * Math.cos(a);
        y2 = -0.78 - 0.34 * t;
        z2 = rad * Math.sin(a);
      } else {
        const n = N - nGlass - nNeck - nBase;
        const t = (i - nGlass - nNeck - nBase + 0.5) / n;
        this.isFilament[i] = 1;
        z2 = 0;
        if (t < 0.3) {
          x2 = -0.2;
          y2 = -0.3 + (t / 0.3) * 0.4;
        } else if (t < 0.7) {
          const ang = Math.PI * (1 - (t - 0.3) / 0.4);
          x2 = 0.2 * Math.cos(ang);
          y2 = 0.1 + 0.2 * Math.sin(ang);
        } else {
          x2 = 0.2;
          y2 = 0.1 - ((t - 0.7) / 0.3) * 0.4;
        }
      }

      this.bx[i] = x2;
      this.by[i] = y2 + 0.06;
      this.bz[i] = z2;
      this.jx[i] = rnd() * 2 - 1;
      this.jy[i] = rnd() * 2 - 1;
      this.jz[i] = rnd() * 2 - 1;
    }
  }

  /* 0 = Earth, 1 = bulb. Earth 4.5s, morph 2s, bulb 3.5s, morph 2s */
  private morph(p: number): number {
    if (p < 4.5) return 0;
    if (p < 6.5) return ease((p - 4.5) / 2);
    if (p < 10) return 1;
    return 1 - ease((p - 10) / 2);
  }

  private readonly frame = (ms: number): void => {
    const ctx = this.ctx;
    const { N, dpr } = this;
    const t = this.reduceMotion ? 8 : ms / 1000;
    const m = this.reduceMotion ? 1 : this.morph(t % this.CYCLE);
    const lit = Math.pow(m, 4);
    const scat = Math.sin(m * Math.PI) * 0.55;
    const rot = (1 - m) * (t * 0.35 + 2.2) + m * 0.35 * Math.sin(t * 0.7);
    const tilt = 0.35 * (1 - m * 0.9);
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const cw = this.stageRef.nativeElement.width;
    const ch = this.stageRef.nativeElement.height;
    const cx = (this.w / 2) * dpr;
    const cy = (this.h / 2) * dpr;
    const R = Math.min(this.w * 0.34, this.h * 0.46) * dpr;
    const f = 3;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    /* Planet body + atmosphere (fades out as it becomes a bulb) */
    const pa = 1 - m;
    if (pa > 0.01) {
      ctx.globalCompositeOperation = 'source-over';
      const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, `rgba(30,86,190,${0.95 * pa})`);
      body.addColorStop(0.7, `rgba(12,38,110,${0.95 * pa})`);
      body.addColorStop(1, `rgba(6,16,52,${0.95 * pa})`);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.2832);
      ctx.fill();

      const atm = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.22);
      atm.addColorStop(0, `rgba(56,189,248,${0.5 * pa})`);
      atm.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.22, 0, 6.2832);
      ctx.fill();
    }

    /* Warm bulb glow */
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * (1.5 + lit * 0.5));
    glow.addColorStop(0, `rgba(251,191,36,${0.38 * lit})`);
    glow.addColorStop(0.5, `rgba(251,146,60,${0.12 * lit})`);
    glow.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, cw, ch);

    /* Dots */
    for (let i = 0; i < N; i++) {
      const x = mix(this.gx[i], this.bx[i], m) + this.jx[i] * scat;
      const y = mix(this.gy[i], this.by[i], m) + this.jy[i] * scat;
      const z = mix(this.gz[i], this.bz[i], m) + this.jz[i] * scat;

      const x1 = x * cr + z * sr;
      const z1 = -x * sr + z * cr;
      const y1 = y * ct - z1 * st;
      const z2 = y * st + z1 * ct;

      if (z2 < 0 && m < 0.5 && pa > 0.5) continue; /* far side hidden */

      const s = f / (f + z2);
      const px = cx + x1 * s * R;
      const py = cy - y1 * s * R;
      const depth = clamp((z2 + 1.2) / 2.4);
      const fil = this.isFilament[i] === 1;
      const ld = this.isLandPt[i] === 1;

      const br = mix(ld ? 74 : 59, 167, m);
      const bg = mix(ld ? 222 : 130, 139, m);
      const bb = mix(ld ? 128 : 246, 250, m);
      const rC = mix(br, fil ? 255 : 253, lit);
      const gC = mix(bg, fil ? 250 : 200, lit);
      const bC = mix(bb, fil ? 225 : 90, lit);

      const shade = clamp(0.5 + 0.6 * (-x1 * 0.4 + y1 * 0.5 + z2 * 0.7));
      const alpha =
        (0.3 + 0.7 * depth) *
        mix(0.45 + 0.55 * shade, 1, m) *
        (1 - scat * 0.35) *
        mix(ld ? 1 : 0.28, 1, m) *
        (fil ? mix(0.5, 1, lit) : 1);

      ctx.fillStyle =
        `rgba(${rC | 0},${gC | 0},${bC | 0},${alpha.toFixed(3)})`;
      const rad =
        (mix(ld ? 1.5 : 0.8, 1, m) + depth * 0.8 + (fil ? lit * 1.6 : 0)) *
        s * dpr;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, 6.2832);
      ctx.fill();
    }

    if (!this.reduceMotion) {
      this.raf = requestAnimationFrame(this.frame);
    }
  };
}
