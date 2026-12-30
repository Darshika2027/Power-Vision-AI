import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject
} from '@angular/core';

import * as THREE from 'three';

@Component({
  selector: 'app-tool-scene',
  standalone: true,
  template: '<div #sceneHost class="tool-scene-host" aria-hidden="true"></div>',
  styleUrl: './tool-scene.component.scss'
})
export class ToolSceneComponent implements AfterViewInit, OnDestroy {
  @ViewChild('sceneHost', { static: true })
  private readonly hostRef!: ElementRef<HTMLDivElement>;

  private readonly zone = inject(NgZone);

  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private visualGroup?: THREE.Group;
  private camera?: THREE.PerspectiveCamera;
  private animationFrame = 0;
  private resizeObserver?: ResizeObserver;

  private readonly disposableObjects: THREE.Object3D[] = [];

  private bigGear?: THREE.Group;
  private smallGear?: THREE.Group;
  private drill?: THREE.Group;
  private floatingObjects: THREE.Group[] = [];
  private particles?: THREE.Points;

  private targetMouseX = 0;
  private targetMouseY = 0;
  private currentMouseX = 0;
  private currentMouseY = 0;

  private startTime = 0;
  private reducedMotion = false;

  private readonly onPointerMove = (event: PointerEvent): void => {
    const bounds = this.hostRef.nativeElement.getBoundingClientRect();

    if (!bounds.width || !bounds.height) {
      return;
    }

    this.targetMouseX =
      ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;

    this.targetMouseY =
      ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
  };

  private readonly onPointerLeave = (): void => {
    this.targetMouseX = 0;
    this.targetMouseY = 0;
  };

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') {
      return;
    }

    this.reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    try {
      this.initializeScene();
    } catch {
      // WebGL may be unavailable; the rest of the login page remains usable.
    }
  }

  private initializeScene(): void {
    const host = this.hostRef.nativeElement;

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    this.scene = new THREE.Scene();
    this.visualGroup = new THREE.Group();
    this.scene.add(this.visualGroup);

    this.camera = new THREE.PerspectiveCamera(
      38,
      width / height,
      0.1,
      100
    );

    this.camera.position.set(0, 0, 12);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power'
    });

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    host.appendChild(this.renderer.domElement);

    this.addLighting();
    this.createGears();
    this.createDrill();
    this.createFloatingNuts();
    this.createSparks();
    this.visualGroup!.updateMatrixWorld(true);
    const visualBounds = new THREE.Box3().setFromObject(this.visualGroup!);
    if (!visualBounds.isEmpty()) {
      const visualCenter = visualBounds.getCenter(new THREE.Vector3());
      this.visualGroup!.position.x -= visualCenter.x;
    }

    host.addEventListener('pointermove', this.onPointerMove, {
      passive: true
    });

    host.addEventListener('pointerleave', this.onPointerLeave);

    this.resizeObserver = new ResizeObserver(() => {
      this.resizeScene();
    });

    this.resizeObserver.observe(host);

    this.startTime = performance.now();

    this.zone.runOutsideAngular(() => {
      this.animate();
    });
  }

  private addLighting(): void {
    if (!this.scene) return;

    const ambient = new THREE.AmbientLight(0xb9c7ff, 1.8);
    this.scene.add(ambient);

    const purpleLight = new THREE.PointLight(0x8057ff, 65, 15);
    purpleLight.position.set(-3, 2.5, 4);
    this.scene.add(purpleLight);

    const blueLight = new THREE.PointLight(0x38bdf8, 55, 14);
    blueLight.position.set(3, -2, 3);
    this.scene.add(blueLight);

    const rimLight = new THREE.DirectionalLight(0xe4e9ff, 2.5);
    rimLight.position.set(2, 5, 7);
    this.scene.add(rimLight);
  }

  private createGear(
    teeth: number,
    radius: number,
    depth: number,
    color: number
  ): THREE.Group {
    const shape = new THREE.Shape();
    const segments = teeth * 4;

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const phase = i % 4;

      const toothRadius = phase === 1 || phase === 2
        ? radius * 1.13
        : radius * 0.91;

      const x = Math.cos(angle) * toothRadius;
      const y = Math.sin(angle) * toothRadius;

      if (i === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    }

    shape.closePath();

    const holeRadius = radius * 0.3;
    const hole = new THREE.Path();

    hole.absarc(
      0,
      0,
      holeRadius,
      0,
      Math.PI * 2,
      true
    );

    shape.holes.push(hole);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045
    });

    const material = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.72,
      roughness: 0.27,
      emissive: color,
      emissiveIntensity: 0.12
    });

    const gear = new THREE.Group();

    const body = new THREE.Mesh(geometry, material);
    body.position.z = -depth / 2;
    gear.add(body);

    const hubGeometry = new THREE.CylinderGeometry(
      holeRadius * 0.85,
      holeRadius * 0.85,
      depth * 1.4,
      32
    );

    const hubMaterial = new THREE.MeshStandardMaterial({
      color: 0x202849,
      metalness: 0.9,
      roughness: 0.25
    });

    const hub = new THREE.Mesh(hubGeometry, hubMaterial);
    hub.rotation.x = Math.PI / 2;
    gear.add(hub);

    const spokeMaterial = new THREE.MeshStandardMaterial({
      color: 0xc3b6ff,
      metalness: 0.8,
      roughness: 0.3
    });

    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.58, 0.055, depth * 0.38),
        spokeMaterial
      );

      spoke.rotation.z = (i / 6) * Math.PI;
      spoke.position.z = depth * 0.35;
      gear.add(spoke);
    }

    this.disposableObjects.push(gear);

    return gear;
  }

  private createGears(): void {
    if (!this.scene) return;

    this.bigGear = this.createGear(
      24,
      1.45,
      0.35,
      0x8054ed
    );

    this.bigGear.position.set(-1.25, 0.55, -0.2);
    this.visualGroup!.add(this.bigGear);

    this.smallGear = this.createGear(
      16,
      0.82,
      0.3,
      0x278bdc
    );

    this.smallGear.position.set(1.05, -0.95, 0.05);
    this.visualGroup!.add(this.smallGear);
  }

  private makeMetal(
    color: number,
    metalness = 0.65,
    roughness = 0.3
  ): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness
    });
  }

  private createDrill(): void {
    if (!this.scene) return;

    const drill = new THREE.Group();

    const bodyMaterial = this.makeMetal(0x3330a0, 0.62, 0.28);
    const accentMaterial = this.makeMetal(0x42bdf0, 0.55, 0.24);
    const darkMaterial = this.makeMetal(0x101a36, 0.8, 0.35);
    const silverMaterial = this.makeMetal(0xcbd7e8, 0.95, 0.2);

    const mainBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.85, 0.75),
      bodyMaterial
    );

    mainBody.position.set(0.1, 0, 0);
    drill.add(mainBody);

    const topShell = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.22, 0.78),
      accentMaterial
    );

    topShell.position.set(-0.1, 0.52, 0);
    drill.add(topShell);

    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 1.45, 0.66),
      bodyMaterial
    );

    grip.position.set(-0.55, -0.93, 0);
    grip.rotation.z = -0.22;
    drill.add(grip);

    const gripBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.2, 0.75),
      darkMaterial
    );

    gripBase.position.set(-0.64, -1.65, 0);
    gripBase.rotation.z = -0.22;
    drill.add(gripBase);

    const battery = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.48, 0.82),
      darkMaterial
    );

    battery.position.set(-0.5, -1.75, 0);
    drill.add(battery);

    const motorHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.43, 0.43, 0.55, 32),
      darkMaterial
    );

    motorHousing.rotation.z = Math.PI / 2;
    motorHousing.position.set(1.12, 0, 0);
    drill.add(motorHousing);

    const chuck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.19, 0.75, 12),
      silverMaterial
    );

    chuck.rotation.z = Math.PI / 2;
    chuck.position.set(1.75, 0, 0);
    drill.add(chuck);

    const bit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.008, 1.05, 8),
      silverMaterial
    );

    bit.rotation.z = Math.PI / 2;
    bit.position.set(2.55, 0, 0);
    drill.add(bit);

    const trigger = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.2),
      accentMaterial
    );

    trigger.position.set(-0.4, -0.49, 0.36);
    trigger.rotation.z = -0.25;
    drill.add(trigger);

    const sideDetail = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.12, 0.08),
      accentMaterial
    );

    sideDetail.position.set(-0.2, -0.03, 0.41);
    drill.add(sideDetail);

    drill.position.set(0.55, -1.05, 1.0);
    drill.rotation.z = -0.22;
    drill.scale.setScalar(0.85);

    this.visualGroup!.add(drill);
    this.drill = drill;
    this.disposableObjects.push(drill);
  }

  private createFloatingNuts(): void {
    if (!this.scene) return;

    const material = this.makeMetal(0xaebbd0, 0.95, 0.22);
    const purpleMaterial = this.makeMetal(0x8065d9, 0.8, 0.24);

    const positions = [
      [-2.8, 1.9, 0.6],
      [2.7, 1.25, 0.3],
      [2.8, -2.0, 0.5],
      [-2.5, -1.8, 0.7]
    ];

    positions.forEach((position, index) => {
      const nut = new THREE.Group();

      const geometry = new THREE.CylinderGeometry(
        0.25,
        0.25,
        0.15,
        6,
        1,
        false
      );

      const body = new THREE.Mesh(
        geometry,
        index % 2 === 0 ? material : purpleMaterial
      );

      body.rotation.x = Math.PI / 2;
      nut.add(body);

      const hole = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.035, 8, 6),
        this.makeMetal(0x26314d, 0.9, 0.3)
      );

      hole.position.z = 0.09;
      nut.add(hole);

      nut.position.set(
        position[0],
        position[1],
        position[2]
      );

      nut.scale.setScalar(index === 0 ? 1.15 : 0.85);

      this.visualGroup?.add(nut);
      this.floatingObjects.push(nut);
      this.disposableObjects.push(nut);
    });
  }

  private createSparks(): void {
    if (!this.scene) return;

    const count = 85;
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 7;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4.5;
      positions[i * 3 + 2] = Math.random() * 2 - 0.5;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0x7dcfff,
      size: 0.035,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.particles = new THREE.Points(geometry, material);
    this.visualGroup!.add(this.particles);
    this.disposableObjects.push(this.particles);
  }

  private resizeScene(): void {
    if (!this.renderer || !this.camera) return;

    const host = this.hostRef.nativeElement;
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  private animate = (): void => {
    if (!this.renderer || !this.scene || !this.camera) {
      return;
    }

    this.animationFrame = requestAnimationFrame(this.animate);

    const elapsed = (performance.now() - this.startTime) / 1000;

    if (!this.reducedMotion) {
      if (this.bigGear) {
        this.bigGear.rotation.z = elapsed * 0.18;
      }

      if (this.smallGear) {
        this.smallGear.rotation.z = -elapsed * 0.27;
      }

      this.floatingObjects.forEach((object, index) => {
        object.rotation.z = elapsed * (index % 2 ? -0.25 : 0.2);
        object.position.y += Math.sin(elapsed * 0.8 + index) * 0.0007;
      });

      if (this.drill) {
        this.drill.position.y =
          -1.05 + Math.sin(elapsed * 0.7) * 0.055;
      }

      if (this.particles) {
        this.particles.rotation.z = elapsed * 0.025;
      }

      this.currentMouseX +=
        (this.targetMouseX - this.currentMouseX) * 0.025;

      this.currentMouseY +=
        (this.targetMouseY - this.currentMouseY) * 0.025;

      this.camera.position.x = this.currentMouseX * 0.22;
      this.camera.position.y = -this.currentMouseY * 0.16;
      this.camera.lookAt(0, 0, 0);
    }

    this.renderer.render(this.scene, this.camera);
  };

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationFrame);

    this.resizeObserver?.disconnect();

    const host = this.hostRef.nativeElement;

    host.removeEventListener('pointermove', this.onPointerMove);
    host.removeEventListener('pointerleave', this.onPointerLeave);

    if (this.scene) {
      this.scene.traverse(object => {
        if (object instanceof THREE.Mesh ||
            object instanceof THREE.Points ||
            object instanceof THREE.Line) {
          object.geometry.dispose();

          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach((material: THREE.Material) => material.dispose());
        }
      });
    }

    this.renderer?.renderLists.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();

    this.disposableObjects.length = 0;
    this.floatingObjects.length = 0;

    this.renderer = undefined;
    this.scene = undefined;
    this.camera = undefined;
  }
}
