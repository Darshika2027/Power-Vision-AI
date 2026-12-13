import { ParticleBulbComponent } from './particle-bulb.component';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as THREE from 'three';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, ParticleBulbComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements AfterViewInit, OnDestroy {

  @ViewChild('animationHost')
  animationHost!: ElementRef<HTMLDivElement>;

  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;

  private earthGroup?: THREE.Group;
  private bulbGroup?: THREE.Group;

  private earthParticles?: THREE.Points;
  private bulbParticles?: THREE.Points;

  private earthMaterial?: THREE.PointsMaterial;
  private bulbMaterial?: THREE.PointsMaterial;

  private earthShell?: THREE.Mesh;
  private bulbShell?: THREE.Mesh;

  private animationFrameId = 0;
  private resizeObserver?: ResizeObserver;
  private clock = new THREE.Clock();

  private readonly particleCount = 1800;

  private earthTarget = new Float32Array(this.particleCount * 3);
  private earthScatter = new Float32Array(this.particleCount * 3);

  private bulbTarget = new Float32Array(this.particleCount * 3);
  private bulbScatter = new Float32Array(this.particleCount * 3);

  private earthPositions = new Float32Array(this.particleCount * 3);
  private bulbPositions = new Float32Array(this.particleCount * 3);

  private readonly cycleDuration = 12;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') {
      return;
    }

    this.initializeAnimation();
  }

  private initializeAnimation(): void {
    const host = this.animationHost?.nativeElement;

    if (!host) {
      return;
    }

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      42,
      width / height,
      0.1,
      100
    );

    this.camera.position.set(0, 0, 5.2);

    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power'
      });
    } catch (error) {
      console.error('Three.js WebGL initialization failed:', error);
      return;
    }

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.7)
    );

    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);

    host.appendChild(this.renderer.domElement);

    this.earthGroup = new THREE.Group();
    this.bulbGroup = new THREE.Group();

    this.scene.add(this.earthGroup);
    this.scene.add(this.bulbGroup);

    this.createEarth();
    this.createLightbulb();

    this.resizeObserver = new ResizeObserver(() => {
      this.resizeRenderer();
    });

    this.resizeObserver.observe(host);

    this.animate();
  }

  private createEarth(): void {
    if (!this.earthGroup) return;

    const geometry = new THREE.BufferGeometry();

    const positions = new Float32Array(this.particleCount * 3);
    const colors = new Float32Array(this.particleCount * 3);

    const color = new THREE.Color();

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < this.particleCount; i++) {
      const y = 1 - (i / (this.particleCount - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;

      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      const index = i * 3;

      this.earthTarget[index] = x * 1.05;
      this.earthTarget[index + 1] = y * 1.05;
      this.earthTarget[index + 2] = z * 1.05;

      this.earthScatter[index] = (Math.random() - 0.5) * 6;
      this.earthScatter[index + 1] = (Math.random() - 0.5) * 6;
      this.earthScatter[index + 2] = (Math.random() - 0.5) * 6;

      positions[index] = this.earthScatter[index];
      positions[index + 1] = this.earthScatter[index + 1];
      positions[index + 2] = this.earthScatter[index + 2];

      color.setHSL(
        0.53 + Math.random() * 0.055,
        0.85,
        0.52 + Math.random() * 0.3
      );

      colors[index] = color.r;
      colors[index + 1] = color.g;
      colors[index + 2] = color.b;
    }

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      'color',
      new THREE.BufferAttribute(colors, 3)
    );

    this.earthMaterial = new THREE.PointsMaterial({
      size: 0.028,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.earthParticles = new THREE.Points(
      geometry,
      this.earthMaterial
    );

    this.earthGroup.add(this.earthParticles);

    const shellGeometry = new THREE.SphereGeometry(1.035, 32, 24);

    const shellMaterial = new THREE.MeshBasicMaterial({
      color: 0x168bd8,
      wireframe: true,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });

    this.earthShell = new THREE.Mesh(
      shellGeometry,
      shellMaterial
    );

    this.earthGroup.add(this.earthShell);
  }

  private createLightbulb(): void {
    if (!this.bulbGroup) return;

    const profile = [
      new THREE.Vector2(0.25, -1.15),
      new THREE.Vector2(0.34, -1.15),
      new THREE.Vector2(0.34, -0.85),
      new THREE.Vector2(0.25, -0.65),
      new THREE.Vector2(0.34, -0.45),
      new THREE.Vector2(0.53, -0.10),
      new THREE.Vector2(0.62, 0.30),
      new THREE.Vector2(0.58, 0.65),
      new THREE.Vector2(0.40, 0.98),
      new THREE.Vector2(0.18, 1.15),
      new THREE.Vector2(0.02, 1.20)
    ];

    const bulbGeometry = new THREE.LatheGeometry(
      profile,
      40
    );

    const vertices = bulbGeometry.getAttribute('position');

    const colors = new Float32Array(this.particleCount * 3);
    const positions = new Float32Array(this.particleCount * 3);

    const color = new THREE.Color();

    for (let i = 0; i < this.particleCount; i++) {
      const vertexIndex = Math.floor(
        Math.random() * vertices.count
      );

      const index = i * 3;

      this.bulbTarget[index] =
        vertices.getX(vertexIndex);

      this.bulbTarget[index + 1] =
        vertices.getY(vertexIndex);

      this.bulbTarget[index + 2] =
        vertices.getZ(vertexIndex);

      this.bulbScatter[index] = (Math.random() - 0.5) * 6;
      this.bulbScatter[index + 1] = (Math.random() - 0.5) * 6;
      this.bulbScatter[index + 2] = (Math.random() - 0.5) * 6;

      positions[index] = this.bulbScatter[index];
      positions[index + 1] = this.bulbScatter[index + 1];
      positions[index + 2] = this.bulbScatter[index + 2];

      color.setHSL(
        0.10 + Math.random() * 0.045,
        0.9,
        0.52 + Math.random() * 0.3
      );

      colors[index] = color.r;
      colors[index + 1] = color.g;
      colors[index + 2] = color.b;
    }

    const particleGeometry = new THREE.BufferGeometry();

    particleGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    particleGeometry.setAttribute(
      'color',
      new THREE.BufferAttribute(colors, 3)
    );

    this.bulbMaterial = new THREE.PointsMaterial({
      size: 0.033,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.bulbParticles = new THREE.Points(
      particleGeometry,
      this.bulbMaterial
    );

    this.bulbGroup.add(this.bulbParticles);

    const shellMaterial = new THREE.MeshBasicMaterial({
      color: 0xffbd55,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.bulbShell = new THREE.Mesh(
      bulbGeometry,
      shellMaterial
    );

    this.bulbGroup.add(this.bulbShell);

    const baseGeometry = new THREE.CylinderGeometry(
      0.25,
      0.30,
      0.25,
      24
    );

    const baseMaterial = new THREE.MeshBasicMaterial({
      color: 0x9b7043,
      transparent: true,
      opacity: 0,
      wireframe: true
    });

    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = -1.12;

    this.bulbGroup.add(base);
  }

  private smooth(value: number): number {
    const t = THREE.MathUtils.clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  private updateParticles(
    current: Float32Array,
    from: Float32Array,
    to: Float32Array,
    progress: number
  ): void {
    const t = this.smooth(progress);

    for (let i = 0; i < current.length; i++) {
      current[i] = THREE.MathUtils.lerp(
        from[i],
        to[i],
        t
      );
    }
  }

  private animate = (): void => {
    if (
      !this.renderer ||
      !this.scene ||
      !this.camera ||
      !this.earthParticles ||
      !this.bulbParticles ||
      !this.earthMaterial ||
      !this.bulbMaterial ||
      !this.earthGroup ||
      !this.bulbGroup
    ) {
      return;
    }

    this.animationFrameId = requestAnimationFrame(this.animate);

    const elapsed = this.clock.getElapsedTime();
    const time = elapsed % this.cycleDuration;

    let earthOpacity = 0;
    let bulbOpacity = 0;

    // EARTH: assemble, rotate and dissolve.
    if (time < 2.2) {
      const progress = this.smooth(time / 2.2);

      this.updateParticles(
        this.earthPositions,
        this.earthScatter,
        this.earthTarget,
        progress
      );

      earthOpacity = progress;

    } else if (time < 4.2) {
      this.earthPositions.set(this.earthTarget);
      earthOpacity = 1;

    } else if (time < 5.4) {
      const progress = (time - 4.2) / 1.2;

      this.updateParticles(
        this.earthPositions,
        this.earthTarget,
        this.earthScatter,
        progress
      );

      earthOpacity = 1 - this.smooth(progress);
    } else {
      this.earthPositions.set(this.earthScatter);
      earthOpacity = 0;
    }

    // LIGHTBULB: assemble, glow and dissolve.
    if (time < 5.2) {
      this.bulbPositions.set(this.bulbScatter);
      bulbOpacity = 0;

    } else if (time < 7.5) {
      const progress = (time - 5.2) / 2.3;

      this.updateParticles(
        this.bulbPositions,
        this.bulbScatter,
        this.bulbTarget,
        progress
      );

      bulbOpacity = this.smooth(progress);

    } else if (time < 10.7) {
      this.bulbPositions.set(this.bulbTarget);
      bulbOpacity = 1;

    } else {
      const progress = (time - 10.7) / 1.3;

      this.updateParticles(
        this.bulbPositions,
        this.bulbTarget,
        this.bulbScatter,
        progress
      );

      bulbOpacity = 1 - this.smooth(progress);
    }

    const earthAttribute =
      this.earthParticles.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;

    earthAttribute.array.set(this.earthPositions);
    earthAttribute.needsUpdate = true;

    const bulbAttribute =
      this.bulbParticles.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;

    bulbAttribute.array.set(this.bulbPositions);
    bulbAttribute.needsUpdate = true;

    this.earthMaterial.opacity = earthOpacity;
    this.bulbMaterial.opacity = bulbOpacity;

    if (this.earthShell) {
      const material = this.earthShell.material as THREE.MeshBasicMaterial;
      material.opacity = earthOpacity * 0.16;
    }

    if (this.bulbShell) {
      const material = this.bulbShell.material as THREE.MeshBasicMaterial;

      const glowPulse =
        0.5 + 0.5 * Math.sin(elapsed * 3.2);

      const glowAmount =
        time >= 7.5 && time < 10.7
          ? 0.055 + glowPulse * 0.045
          : 0;

      material.opacity = bulbOpacity * glowAmount;
    }

    this.earthGroup.rotation.y =
      elapsed * 0.35;

    this.earthGroup.rotation.x =
      Math.sin(elapsed * 0.3) * 0.08;

    this.bulbGroup.rotation.y =
      Math.sin(elapsed * 0.65) * 0.10;

    const pulse =
      time >= 7.5 && time < 10.7
        ? 1 + Math.sin(elapsed * 3.2) * 0.025
        : 1;

    this.bulbGroup.scale.setScalar(pulse);

    this.renderer.render(this.scene, this.camera);
  };

  private resizeRenderer(): void {
    if (
      !this.renderer ||
      !this.camera ||
      !this.animationHost
    ) {
      return;
    }

    const host = this.animationHost.nativeElement;

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  onSubmit(): void {
    console.log('Login submitted');
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationFrameId);

    this.resizeObserver?.disconnect();

    if (this.scene) {
      this.scene.traverse((object) => {
        if (object instanceof THREE.Points || object instanceof THREE.Mesh) {
          object.geometry.dispose();

          const material = object.material;

          if (Array.isArray(material)) {
            material.forEach((item) => item.dispose());
          } else {
            material.dispose();
          }
        }
      });
    }

    this.renderer?.dispose();
    this.renderer?.domElement.remove();

    this.renderer = undefined;
    this.scene = undefined;
    this.camera = undefined;
  }
}

