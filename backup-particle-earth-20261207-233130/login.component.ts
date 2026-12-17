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

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private earth!: THREE.Mesh;
  private atmosphere!: THREE.Mesh;
  private stars!: THREE.Points;

  private animationFrame = 0;
  private resizeObserver?: ResizeObserver;
  private destroyed = false;

  onSubmit(): void {
    console.log('Login submitted');
  }

  ngAfterViewInit(): void {
    this.initializeEarth();
  }

  private initializeEarth(): void {
    const host = this.earthHost.nativeElement;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      38,
      1,
      0.1,
      100
    );

    this.camera.position.set(0, 0, 5.4);

    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch {
      host.classList.add('earth-fallback');
      return;
    }

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.7)
    );

    this.renderer.setSize(
      host.clientWidth || 500,
      host.clientHeight || 500
    );

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    host.appendChild(this.renderer.domElement);

    this.scene.add(
      new THREE.AmbientLight(0x6688cc, 1.7)
    );

    const sunlight = new THREE.DirectionalLight(0xffffff, 3.2);
    sunlight.position.set(-3, 2, 5);
    this.scene.add(sunlight);

    const blueLight = new THREE.PointLight(0x168cff, 3.5, 10);
    blueLight.position.set(3, -1, 3);
    this.scene.add(blueLight);

    const cyanLight = new THREE.PointLight(0x00eaff, 1.8, 8);
    cyanLight.position.set(-3, -2, 2);
    this.scene.add(cyanLight);

    const earthTexture = new THREE.CanvasTexture(
      this.createEarthTexture()
    );

    earthTexture.colorSpace = THREE.SRGBColorSpace;

    const earthGeometry = new THREE.SphereGeometry(1.65, 96, 96);

    const earthMaterial = new THREE.MeshPhongMaterial({
      map: earthTexture,
      shininess: 24,
      specular: new THREE.Color(0x397cba)
    });

    this.earth = new THREE.Mesh(earthGeometry, earthMaterial);
    this.earth.rotation.z = 0.12;
    this.scene.add(this.earth);

    // Atmospheric blue glow
    const atmosphereGeometry = new THREE.SphereGeometry(
      1.76,
      96,
      96
    );

    const atmosphereMaterial = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;

        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;

        void main() {
          float intensity = pow(
            0.72 - dot(
              normalize(vNormal),
              normalize(vPosition)
            ),
            3.0
          );

          vec3 blue = vec3(0.04, 0.42, 1.0);
          vec3 cyan = vec3(0.0, 0.85, 1.0);

          vec3 glow = mix(blue, cyan, intensity);
          gl_FragColor = vec4(glow, intensity * 0.85);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false
    });

    this.atmosphere = new THREE.Mesh(
      atmosphereGeometry,
      atmosphereMaterial
    );

    this.scene.add(this.atmosphere);

    // Background stars
    this.createStars();

    this.resizeObserver = new ResizeObserver(() => {
      this.resizeEarth();
    });

    this.resizeObserver.observe(host);

    this.resizeEarth();

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reducedMotion) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.animate();
    }
  }

  private createEarthTexture(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return canvas;
    }

    const width = canvas.width;
    const height = canvas.height;

    const ocean = ctx.createLinearGradient(0, 0, width, height);
    ocean.addColorStop(0, '#07366c');
    ocean.addColorStop(0.45, '#0875b8');
    ocean.addColorStop(1, '#031c4b');

    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, width, height);

    // Ocean illumination
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      20,
      width * 0.5,
      height * 0.48,
      width * 0.55
    );

    glow.addColorStop(0, 'rgba(42, 167, 255, 0.35)');
    glow.addColorStop(1, 'rgba(0, 20, 70, 0)');

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Subtle latitude and longitude lines
    ctx.strokeStyle = 'rgba(110, 215, 255, 0.13)';
    ctx.lineWidth = 2;

    for (let i = 1; i < 8; i++) {
      const y = (height / 8) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    for (let i = 1; i < 16; i++) {
      const x = (width / 16) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Stylized continent shapes
    const continents: number[][][] = [
      [
        [0.08, 0.15], [0.14, 0.09], [0.21, 0.12],
        [0.25, 0.20], [0.23, 0.28], [0.20, 0.34],
        [0.18, 0.43], [0.14, 0.48], [0.12, 0.39],
        [0.09, 0.31], [0.07, 0.22]
      ],
      [
        [0.22, 0.49], [0.27, 0.48], [0.29, 0.57],
        [0.27, 0.68], [0.25, 0.78], [0.22, 0.87],
        [0.20, 0.77], [0.19, 0.65], [0.20, 0.55]
      ],
      [
        [0.43, 0.14], [0.50, 0.10], [0.55, 0.16],
        [0.60, 0.13], [0.65, 0.18], [0.70, 0.16],
        [0.75, 0.24], [0.70, 0.31], [0.65, 0.32],
        [0.62, 0.42], [0.57, 0.44], [0.54, 0.36],
        [0.49, 0.34], [0.46, 0.25]
      ],
      [
        [0.49, 0.42], [0.56, 0.43], [0.60, 0.51],
        [0.58, 0.62], [0.54, 0.73], [0.50, 0.81],
        [0.47, 0.70], [0.46, 0.59], [0.47, 0.49]
      ],
      [
        [0.72, 0.48], [0.78, 0.44], [0.83, 0.48],
        [0.87, 0.56], [0.84, 0.64], [0.79, 0.66],
        [0.75, 0.59]
      ],
      [
        [0.88, 0.72], [0.92, 0.70], [0.95, 0.77],
        [0.92, 0.82], [0.88, 0.79]
      ]
    ];

    const landGradient = ctx.createLinearGradient(0, 100, 0, height);
    landGradient.addColorStop(0, '#72c88a');
    landGradient.addColorStop(0.5, '#318f6c');
    landGradient.addColorStop(1, '#155b55');

    continents.forEach((points) => {
      ctx.beginPath();

      points.forEach(([x, y], index) => {
        const px = x * width;
        const py = y * height;

        if (index === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      });

      ctx.closePath();
      ctx.fillStyle = landGradient;
      ctx.fill();

      ctx.strokeStyle = 'rgba(155, 240, 190, 0.55)';
      ctx.lineWidth = 5;
      ctx.stroke();
    });

    // Polar ice
    ctx.fillStyle = 'rgba(210, 239, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(width * 0.5, 10, width * 0.24, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(width * 0.5, height - 8, width * 0.19, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    return canvas;
  }

  private createStars(): void {
    const count = 650;
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 13;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 2] = -2 - Math.random() * 5;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0x8bdcff,
      size: 0.018,
      transparent: true,
      opacity: 0.75,
      sizeAttenuation: true
    });

    this.stars = new THREE.Points(geometry, material);
    this.scene.add(this.stars);
  }

  private resizeEarth(): void {
    if (!this.renderer || !this.camera) {
      return;
    }

    const host = this.earthHost.nativeElement;
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height, false);
    this.renderer.render(this.scene, this.camera);
  }

  private animate = (): void => {
    if (this.destroyed) {
      return;
    }

    this.animationFrame = requestAnimationFrame(this.animate);

    if (this.earth) {
      this.earth.rotation.y += 0.0018;
    }

    if (this.atmosphere) {
      this.atmosphere.rotation.y += 0.0018;
    }

    if (this.stars) {
      this.stars.rotation.z += 0.00008;
    }

    this.renderer.render(this.scene, this.camera);
  };

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver?.disconnect();

    if (this.scene) {
      this.scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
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

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}