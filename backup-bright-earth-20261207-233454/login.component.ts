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
  private particleGeometry!: THREE.BufferGeometry;
  private particleMaterial!: THREE.PointsMaterial;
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

    if (!host) {
      return;
    }

    try {
      this.scene = new THREE.Scene();

      this.camera = new THREE.PerspectiveCamera(
        42,
        1,
        0.1,
        100
      );

      this.camera.position.set(0, 0, 5.2);

      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });

      this.renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.75)
      );

      this.renderer.setSize(
        Math.max(host.clientWidth, 1),
        Math.max(host.clientHeight, 1)
      );

      this.renderer.setClearColor(0x000000, 0);
      host.appendChild(this.renderer.domElement);

      this.earthGroup = new THREE.Group();
      this.earthGroup.position.set(0.42, -0.02, 0);
      this.scene.add(this.earthGroup);

      this.createParticleEarth();
      this.createAtmosphere();

      window.addEventListener('pointermove', this.onPointerMove);

      this.resizeObserver = new ResizeObserver(() => {
        this.resizeEarth();
      });

      this.resizeObserver.observe(host);

      this.animate();
    } catch (error) {
      console.error('Particle Earth initialization failed:', error);
    }
  }

  private createParticleEarth(): void {
    const particleCount = 18000;
    const radius = 1.48;

    const positions: number[] = [];
    const colors: number[] = [];

    const oceanColor = new THREE.Color(0x075b91);
    const landColor = new THREE.Color(0x36e4ff);
    const brightLandColor = new THREE.Color(0x9af7ff);

    // Fibonacci sphere distribution.
    // No image or Earth texture is used.
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < particleCount; i++) {
      const y = 1 - (i / (particleCount - 1)) * 2;
      const horizontalRadius = Math.sqrt(1 - y * y);

      const theta = goldenAngle * i;

      const x = Math.cos(theta) * horizontalRadius;
      const z = Math.sin(theta) * horizontalRadius;

      const latitude = Math.asin(y) * (180 / Math.PI);
      const longitude = Math.atan2(x, z) * (180 / Math.PI);

      positions.push(
        x * radius,
        y * radius,
        z * radius
      );

      const isLand = this.isLand(latitude, longitude);

      if (isLand) {
        const variation = Math.random();

        const color = variation > 0.82
          ? brightLandColor
          : landColor;

        colors.push(color.r, color.g, color.b);
      } else {
        const oceanVariation = 0.65 + Math.random() * 0.35;

        colors.push(
          oceanColor.r * oceanVariation,
          oceanColor.g * oceanVariation,
          oceanColor.b * oceanVariation
        );
      }
    }

    this.particleGeometry = new THREE.BufferGeometry();

    this.particleGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    this.particleGeometry.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );

    this.particleMaterial = new THREE.PointsMaterial({
      size: 0.018,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      sizeAttenuation: true,
      depthWrite: false
    });

    const earthParticles = new THREE.Points(
      this.particleGeometry,
      this.particleMaterial
    );

    this.earthGroup.add(earthParticles);
  }

  // Approximate continent shapes using mathematical regions.
  // This creates the land pattern directly from 3D particles.
  private isLand(latitude: number, longitude: number): boolean {

    const ellipse = (
      lat: number,
      lon: number,
      centerLat: number,
      centerLon: number,
      radiusLat: number,
      radiusLon: number
    ): boolean => {

      let lonDifference = Math.abs(lon - centerLon);

      if (lonDifference > 180) {
        lonDifference = 360 - lonDifference;
      }

      const latPart = (lat - centerLat) / radiusLat;
      const lonPart = lonDifference / radiusLon;

      return latPart * latPart + lonPart * lonPart < 1;
    };

    return (
      // North America
      ellipse(latitude, longitude, 48, -108, 28, 39) ||

      // Central America
      ellipse(latitude, longitude, 16, -88, 13, 15) ||

      // South America
      ellipse(latitude, longitude, -16, -62, 39, 20) ||

      // Greenland
      ellipse(latitude, longitude, 73, -42, 13, 17) ||

      // Europe
      ellipse(latitude, longitude, 52, 12, 17, 24) ||

      // Africa
      ellipse(latitude, longitude, 5, 20, 38, 23) ||

      // Asia
      ellipse(latitude, longitude, 43, 82, 29, 59) ||

      // India
      ellipse(latitude, longitude, 21, 78, 16, 11) ||

      // South East Asia
      ellipse(latitude, longitude, 8, 111, 13, 24) ||

      // Japan
      ellipse(latitude, longitude, 37, 139, 11, 8) ||

      // Australia
      ellipse(latitude, longitude, -25, 134, 14, 20) ||

      // Madagascar
      ellipse(latitude, longitude, -19, 47, 12, 5)
    );
  }

  private createAtmosphere(): void {
    const atmosphereGeometry = new THREE.SphereGeometry(1.53, 48, 48);

    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x12aaff,
      transparent: true,
      opacity: 0.075,
      side: THREE.BackSide,
      depthWrite: false
    });

    const atmosphere = new THREE.Mesh(
      atmosphereGeometry,
      atmosphereMaterial
    );

    this.earthGroup.add(atmosphere);

    // Subtle outer particle halo.
    const haloGeometry = new THREE.SphereGeometry(1.62, 28, 28);

    const haloMaterial = new THREE.MeshBasicMaterial({
      color: 0x087dbb,
      wireframe: true,
      transparent: true,
      opacity: 0.055,
      depthWrite: false
    });

    const halo = new THREE.Mesh(haloGeometry, haloMaterial);
    this.earthGroup.add(halo);
  }

  private resizeEarth(): void {
    if (!this.renderer || !this.camera || !this.earthHost) {
      return;
    }

    const host = this.earthHost.nativeElement;
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.75)
    );
  }

  private animate = (): void => {
    this.animationFrameId = requestAnimationFrame(this.animate);

    if (this.earthGroup) {
      this.earthGroup.rotation.y += 0.0015;

      this.earthGroup.rotation.x +=
        (this.pointerY * 0.055 - this.earthGroup.rotation.x) * 0.018;

      this.earthGroup.rotation.z +=
        (this.pointerX * 0.025 - this.earthGroup.rotation.z) * 0.018;
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationFrameId);

    window.removeEventListener('pointermove', this.onPointerMove);

    this.resizeObserver?.disconnect();

    if (this.earthGroup) {
      this.earthGroup.traverse((object) => {
        if (object instanceof THREE.Mesh) {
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

    this.particleGeometry?.dispose();
    this.particleMaterial?.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}