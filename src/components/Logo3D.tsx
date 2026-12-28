import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OFFICIAL_LOGO_PATH } from '../data/seedData';

interface Logo3DProps {
  className?: string;
}

const _pointer = new THREE.Vector2(0, 0);

/**
 * Interactive Three.js 3D medallion showcasing the exact official AMANA TRAVEL
 * Tiaret logo with brushed-gold bevels, studio PBR reflections, golden lighting,
 * and a cinematic entrance animation.
 */
export const Logo3D: React.FC<Logo3DProps> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 260);

    // Detect software WebGL strictly for rendering cost (never changing scene content)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 0, 6.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio environment reflection for realistic gold highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Balanced warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xf6eed8, 0x052017, 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe7a8, 2.8);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2d8d6e, 1.6);
    rimLight.position.set(-5, -2, -3);
    scene.add(rimLight);

    const sweepLight = new THREE.PointLight(0xffd97d, 4.5, 16);
    sweepLight.position.set(-2.5, 2.0, 3.8);
    scene.add(sweepLight);

    // Composite 3D medallion assembly
    const assembly = new THREE.Group();
    scene.add(assembly);

    const makeHexShape = (radius: number) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        // Pointy-top hexagon matching the official AMANA Kaaba crest
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      return shape;
    };

    // 1. Outer brushed gold chamfered bezel ring
    const outerShape = makeHexShape(1.88);
    const innerHole = makeHexShape(1.68);
    outerShape.holes.push(innerHole);

    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xd4af53,
      metalness: 0.94,
      roughness: 0.2,
      clearcoat: 0.7,
      clearcoatRoughness: 0.15,
      anisotropy: 0.6,
    });

    const outerRimGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 4,
    });
    outerRimGeo.center();
    const outerRim = new THREE.Mesh(outerRimGeo, goldMaterial);
    assembly.add(outerRim);

    // 2. Deep forest emerald core body
    const coreGeo = new THREE.ExtrudeGeometry(makeHexShape(1.72), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    coreGeo.center();
    const emeraldBodyMat = new THREE.MeshStandardMaterial({
      color: 0x06291e,
      metalness: 0.35,
      roughness: 0.52,
    });
    const coreMesh = new THREE.Mesh(coreGeo, emeraldBodyMat);
    assembly.add(coreMesh);

    // 3. Secondary thin inner gold pinstripe halo
    const accentRingShape = makeHexShape(1.66);
    accentRingShape.holes.push(makeHexShape(1.61));
    const accentRingGeo = new THREE.ExtrudeGeometry(accentRingShape, {
      depth: 0.04,
      bevelEnabled: false,
    });
    accentRingGeo.center();
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xf2d98e,
      metalness: 0.98,
      roughness: 0.12,
      emissive: 0x4b380f,
      emissiveIntensity: 0.3,
    });
    const accentFront = new THREE.Mesh(accentRingGeo, accentMat);
    accentFront.position.z = 0.16;
    assembly.add(accentFront);

    const accentBack = accentFront.clone();
    accentBack.position.z = -0.16;
    assembly.add(accentBack);

    // 4. Official logo face plate (circular/hex-fit undistorted original emblem)
    const loader = new THREE.TextureLoader();
    const logoTex = loader.load(OFFICIAL_LOGO_PATH, () => {
      renderer.render(scene, camera);
    });
    logoTex.colorSpace = THREE.SRGBColorSpace;
    logoTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const plateGeo = new THREE.CircleGeometry(1.56, 6);
    // Rotate so flat/pointy hex aligns properly and UV stays upright
    plateGeo.rotateZ(Math.PI / 6);
    // Reset clean square UVs so the official logo is 100% undistorted & upright
    const pos = plateGeo.attributes.position;
    const uv = plateGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Center slightly around the logo hex + Arabic/English title lockup inside the square
      const u = 0.5 + x / 3.25;
      const v = 0.5 + y / 3.25;
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;

    const logoPlateMat = new THREE.MeshStandardMaterial({
      map: logoTex,
      roughness: 0.32,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const frontFace = new THREE.Mesh(plateGeo, logoPlateMat);
    frontFace.position.z = 0.145;
    assembly.add(frontFace);

    const backFace = new THREE.Mesh(plateGeo, logoPlateMat);
    backFace.rotation.y = Math.PI;
    backFace.position.z = -0.145;
    assembly.add(backFace);

    // 5. Six gold corner studs on the bezel
    const studGeo = new THREE.OctahedronGeometry(0.075, 1);
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const stud = new THREE.Mesh(studGeo, accentMat);
      stud.position.set(Math.cos(angle) * 1.78, Math.sin(angle) * 1.78, 0.18);
      assembly.add(stud);
    }

    // 6. Subtle floating golden dust motes around the crest
    const moteCount = 48;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const r = 2.0 + Math.random() * 1.3;
      const theta = Math.random() * Math.PI * 2;
      const z = (Math.random() - 0.5) * 1.6;
      motePositions[i * 3] = Math.cos(theta) * r;
      motePositions[i * 3 + 1] = Math.sin(theta) * r;
      motePositions[i * 3 + 2] = z;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xf1d58a,
      size: 0.055,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // 7. Outer orbital thin gold halo ring
    const haloGeo = new THREE.TorusGeometry(2.26, 0.012, 12, 96);
    const halo = new THREE.Mesh(haloGeo, accentMat);
    halo.rotation.x = Math.PI * 0.42;
    halo.rotation.y = Math.PI * 0.12;
    scene.add(halo);

    // Initial cinematic entrance state
    assembly.rotation.y = -Math.PI * 0.65;
    assembly.scale.setScalar(0.55);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    const onPointerLeave = () => {
      _pointer.set(0, 0);
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let alive = true;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (!alive) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (!alive) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Cinematic scale-in settling
      const nextScale = THREE.MathUtils.damp(assembly.scale.x, 1, 3.2, dt);
      assembly.scale.setScalar(nextScale);

      // Gentle ambient float + mouse parallax tilt
      const targetRotY = Math.sin(elapsed * 0.55) * 0.24 + _pointer.x * 0.42;
      const targetRotX = Math.cos(elapsed * 0.42) * 0.08 - _pointer.y * 0.28;
      assembly.rotation.y = THREE.MathUtils.damp(assembly.rotation.y, targetRotY, 2.8, dt);
      assembly.rotation.x = THREE.MathUtils.damp(assembly.rotation.x, targetRotX, 3.4, dt);
      assembly.position.y = Math.sin(elapsed * 1.1) * 0.06;

      // Sweeping golden highlight reflection across metallic bevels
      sweepLight.position.x = Math.sin(elapsed * 0.85) * 3.8;
      sweepLight.position.y = Math.cos(elapsed * 0.6) * 2.4;

      // Slow celestial drift on motes & thin halo
      motes.rotation.z = elapsed * 0.04;
      motes.rotation.y = elapsed * 0.03;
      halo.rotation.z = -elapsed * 0.14;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      outerRimGeo.dispose();
      coreGeo.dispose();
      accentRingGeo.dispose();
      plateGeo.dispose();
      studGeo.dispose();
      moteGeo.dispose();
      haloGeo.dispose();
      goldMaterial.dispose();
      emeraldBodyMat.dispose();
      accentMat.dispose();
      logoPlateMat.dispose();
      logoTex.dispose();
      moteMat.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-label="المجسم ثلاثي الأبعاد للشعار الرسمي لوكالة أمانة للسياحة والأسفار"
      className={`w-full h-full relative select-none ${className}`}
    />
  );
};
