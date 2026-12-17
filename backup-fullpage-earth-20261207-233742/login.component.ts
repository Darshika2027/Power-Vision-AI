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
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements AfterViewInit, OnDestroy {

  @ViewChild('earthHost')
  private earthHost!: ElementRef<HTMLDivElement>;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private earthGroup!: THREE.Group;

  private animationFrameId = 0;
  private resizeObserver?: ResizeObserver;

  private pointerX = 0;
  private pointerY = 0;

  private readonly onPointerMove = (event: PointerEvent): void => {
    this.pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
    this.pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
  };

  onSubmit(): void {
    console.log('Login submitted');
  }

  ngAfterViewInit(): void {
    this.initializeEarth();
  }

  private initializeEarth(): void {
    const host = this.earthHost?.nativeElement;

    if (!host) return;

    try {
      this.scene = new THREE.Scene();

      this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      this.camera.position.set(0, 0, 5.5);

      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });

      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(
        Math.max(host.clientWidth, 1),
        Math.max(host.clientHeight, 1)
      );

      this.renderer.setClearColor(0x000000, 0);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;

      host.appendChild(this.renderer.domElement);

      this.earthGroup = new THREE.Group();
      this.earthGroup.position.set(0.25, -0.05, 0);
      this.scene.add(this.earthGroup);

      this.createEarthParticles();
      this.createAtmosphere();
      this.createOrbitRings();
      this.createBackgroundStars();

      window.addEventListener('pointermove', this.onPointerMove);

      this.resizeObserver = new ResizeObserver(() => this.resizeEarth());
      this.resizeObserver.observe(host);

      this.animate();

    } catch (error) {
      console.error('Earth initialization failed:', error);
    }
  }

  private createEarthParticles(): void {

    const particleCount = 26000;
    const radius = 1.65;

    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];

    const oceanColor = new THREE.Color(0x168fe8);
    const landColor = new THREE.Color(0x49eaff);
    const brightColor = new THREE.Color(0xd8ffff);

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < particleCount; i++) {

      const y = 1 - (i / (particleCount - 1)) * 2;
      const horizontalRadius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;

      const x = Math.cos(theta) * horizontalRadius;
      const z = Math.sin(theta) * horizontalRadius;

      const latitude = Math.asin(y) * 180 / Math.PI;
      const longitude = Math.atan2(x, z) * 180 / Math.PI;

      // Slight natural surface variation
      const variation = Math.random() * 0.035;

      positions.push(
        x * (radius + variation),
        y * (radius + variation),
        z * (radius + variation)
      );

      const land = this.isLand(latitude, longitude);

      if (land) {
        const color = Math.random() > 0.65 ? brightColor : landColor;
        colors.push(color.r, color.g, color.b);
      } else {
        const brightness = 0.72 + Math.random() * 0.28;

        colors.push(
          oceanColor.r * brightness,
          oceanColor.g * brightness,
          oceanColor.b * brightness
        );
      }

      sizes.push(0.8 + Math.random() * 0.8);
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.setAttribute(
      'size',
      new THREE.Float32BufferAttribute(sizes, 1)
    );

    const material = new THREE.PointsMaterial({
      size: 0.033,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      depthWrite: false,
      toneMapped: false
    });

    const particles = new THREE.Points(geometry, material);
    this.earthGroup.add(particles);
  }

  private isLand(latitude: number, longitude: number): boolean {

    const ellipse = (
      lat: number,
      lon: number,
      centerLat: number,
      centerLon: number,
      radiusLat: number,
      radiusLon: number
    ): boolean => {

      let lonDiff = Math.abs(lon - centerLon);

      if (lonDiff > 180) lonDiff = 360 - lonDiff;

      const a = (lat - centerLat) / radiusLat;
      const b = lonDiff / radiusLon;

      return a * a + b * b < 1;
    };

    return (
      ellipse(latitude, longitude, 48, -108, 28, 39) ||
      ellipse(latitude, longitude, 16, -88, 13, 15) ||
      ellipse(latitude, longitude, -16, -62, 39, 20) ||
      ellipse(latitude, longitude, 73, -42, 13, 17) ||
      ellipse(latitude, longitude, 52, 12, 17, 24) ||
      ellipse(latitude, longitude, 5, 20, 38, 23) ||
      ellipse(latitude, longitude, 43, 82, 29, 59) ||
      ellipse(latitude, longitude, 21, 78, 16, 11) ||
      ellipse(latitude, longitude, 8, 111, 13, 24) ||
      ellipse(latitude, longitude, 37, 139, 11, 8) ||
      ellipse(latitude, longitude, -25, 134, 14, 20) ||
      ellipse(latitude, longitude, -19, 47, 12, 5)
    );
  }

  private createAtmosphere(): void {

    // Outer blue atmospheric glow
    const atmosphereGeometry = new THREE.SphereGeometry(1.78, 64, 64);

    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x078cff,
      transparent: true,
      opacity: 0.15,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });

    this.earthGroup.add(
      new THREE.Mesh(atmosphereGeometry, atmosphereMaterial)
    );

    // Bright cyan inner atmosphere
    const innerGeometry = new THREE.SphereGeometry(1.70, 64, 64);

    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0x31dfff,
      transparent: true,
      opacity: 0.075,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });

    this.earthGroup.add(
      new THREE.Mesh(innerGeometry, innerMaterial)
    );
  }

  private createOrbitRings(): void {

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x24cfff,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.92, 0.004, 8, 180),
      ringMaterial
    );

    ring.rotation.x = Math.PI * 0.32;
    ring.rotation.y = Math.PI * 0.16;

    this.earthGroup.add(ring);
  }

  private createBackgroundStars(): void {

    const count = 700;
    const positions: number[] = [];

    for (let i = 0; i < count; i++) {
      positions.push(
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 7,
        -2 - Math.random() * 4
      );
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0x72dfff,
      size: 0.012,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const stars = new THREE.Points(geometry, material);
    this.scene.add(stars);
  }

  private resizeEarth(): void {

    if (!this.renderer || !this.camera || !this.earthHost) return;

    const host = this.earthHost.nativeElement;
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  private animate = (): void => {

    this.animationFrameId = requestAnimationFrame(this.animate);

    if (this.earthGroup) {

      this.earthGroup.rotation.y += 0.0018;

      this.earthGroup.rotation.x +=
        (this.pointerY * 0.045 - this.earthGroup.rotation.x) * 0.015;

      this.earthGroup.rotation.z +=
        (this.pointerX * 0.025 - this.earthGroup.rotation.z) * 0.015;
    }

    this.renderer.render(this.scene, this.camera);
  };

  ngOnDestroy(): void {

    cancelAnimationFrame(this.animationFrameId);

    window.removeEventListener('pointermove', this.onPointerMove);

    this.resizeObserver?.disconnect();

    if (this.scene) {
      this.scene.traverse((object) => {

        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();

          const material = object.material;

          if (Array.isArray(material)) {
            material.forEach(item => item.dispose());
          } else {
            material.dispose();
          }
        }
      });
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}