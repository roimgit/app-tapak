import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { Tour360Hotspot, Tour360Room } from "./types";
import { createFallbackPanorama } from "./tour-data";

export interface ProjectedHotspot {
  hotspot: Tour360Hotspot;
  x: number;
  y: number;
  visible: boolean;
}

interface Tour360CanvasProps {
  room: Tour360Room;
  autoRotate: boolean;
  fovZoom: number; // 40 .. 85
  exposure?: number; // 0.8 .. 2.5
  onHeadingChange?: (degrees: number) => void;
  onHotspotsUpdate?: (projected: ProjectedHotspot[]) => void;
  onCanvasClick?: () => void;
}

export default function Tour360Canvas({
  room,
  autoRotate,
  fovZoom,
  exposure = 1.35,
  onHeadingChange,
  onHotspotsUpdate,
  onCanvasClick,
}: Tour360CanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoadingTexture, setIsLoadingTexture] = useState(true);

  // Three.js internal references
  const stateRef = useRef({
    renderer: null as THREE.WebGLRenderer | null,
    scene: null as THREE.Scene | null,
    camera: null as THREE.PerspectiveCamera | null,
    mesh: null as THREE.Mesh | null,
    texture: null as THREE.Texture | null,
    animFrameId: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    currentYaw: 0,
    targetYaw: 0,
    currentPitch: 0,
    targetPitch: 0,
    hasMoved: false,
    width: 0,
    height: 0,
  });

  // Sinkronisasi Exposure / Kecerahan
  useEffect(() => {
    const s = stateRef.current;
    if (s.renderer) {
      s.renderer.toneMappingExposure = exposure;
    }
  }, [exposure]);

  // Sinkronisasi FOV saat tombol Zoom ditekan
  useEffect(() => {
    const s = stateRef.current;
    if (s.camera) {
      s.camera.fov = fovZoom;
      s.camera.updateProjectionMatrix();
    }
  }, [fovZoom]);

  // Handler Load Texture Ruangan Baru
  const loadRoomTexture = useCallback((panoramaUrl: string, roomName: string, specsHighlight?: string) => {
    const s = stateRef.current;
    if (!s.mesh) return;

    setIsLoadingTexture(true);
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    const applyTexture = (tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;

      if (s.texture) s.texture.dispose();
      s.texture = tex;

      if (s.mesh) {
        const mat = s.mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(0xffffff);
        mat.map = tex;
        mat.needsUpdate = true;
      }
      setIsLoadingTexture(false);
    };

    loader.load(
      panoramaUrl,
      (tex: THREE.Texture) => applyTexture(tex),
      undefined,
      () => {
        // Fallback procedural panorama jika link gagal
        const fallbackUrl = createFallbackPanorama(roomName, specsHighlight || "");
        loader.load(fallbackUrl, (tex: THREE.Texture) => applyTexture(tex));
      }
    );
  }, []);

  // Update tekstur saat room berubah
  useEffect(() => {
    loadRoomTexture(room.panoramaUrl, room.name, room.specsHighlight);
  }, [room, loadRoomTexture]);

  // Inisialisasi Three.js Canvas
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;
    const s = stateRef.current;
    s.width = width;
    s.height = height;

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(fovZoom, width / height, 1, 1100);

    // Renderer dengan Tone Mapping & Pencahayaan Optimal
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    container.appendChild(renderer.domElement);

    // Sphere geometry (dibalik normal-nya agar sisi dalam bola tampak)
    const geometry = new THREE.SphereGeometry(500, 60, 40);
    geometry.scale(-1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    s.scene = scene;
    s.camera = camera;
    s.renderer = renderer;
    s.mesh = mesh;

    // Load tekstur awal
    loadRoomTexture(room.panoramaUrl, room.name, room.specsHighlight);

    // Render loop
    const animate = () => {
      s.animFrameId = requestAnimationFrame(animate);

      // Auto rotasi halus jika diaktifkan dan user tidak sedang drag
      if (autoRotate && !s.isDragging) {
        s.targetYaw += 0.08;
      }

      // Interpolasi / Damping gerakan kamera
      s.currentYaw += (s.targetYaw - s.currentYaw) * 0.12;
      s.currentPitch += (s.targetPitch - s.currentPitch) * 0.12;
      s.currentPitch = Math.max(-85, Math.min(85, s.currentPitch));

      const phi = THREE.MathUtils.degToRad(90 - s.currentPitch);
      const theta = THREE.MathUtils.degToRad(s.currentYaw);

      const target = new THREE.Vector3(
        500 * Math.sin(phi) * Math.cos(theta),
        500 * Math.cos(phi),
        500 * Math.sin(phi) * Math.sin(theta)
      );
      camera.lookAt(target);
      renderer.render(scene, camera);

      // Hitung kompas heading (derajat 0..360)
      if (onHeadingChange) {
        const heading = (Math.round(-s.currentYaw) % 360 + 360) % 360;
        onHeadingChange(heading);
      }

      // Proyeksikan posisi 2D untuk hotspot
      if (onHotspotsUpdate && room.hotspots?.length > 0) {
        camera.updateMatrixWorld();
        const projectedList: ProjectedHotspot[] = room.hotspots.map((hs) => {
          const hsPhi = THREE.MathUtils.degToRad(90 - hs.pitch);
          const hsTheta = THREE.MathUtils.degToRad(hs.yaw);
          const hsVec = new THREE.Vector3(
            500 * Math.sin(hsPhi) * Math.cos(hsTheta),
            500 * Math.cos(hsPhi),
            500 * Math.sin(hsPhi) * Math.sin(hsTheta)
          );

          hsVec.project(camera);
          const isVisible = hsVec.z < 1;
          const px = (hsVec.x * 0.5 + 0.5) * s.width;
          const py = (-hsVec.y * 0.5 + 0.5) * s.height;

          return {
            hotspot: hs,
            x: px,
            y: py,
            visible: isVisible,
          };
        });
        onHotspotsUpdate(projectedList);
      }
    };
    animate();

    // Resize observer
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      s.width = w;
      s.height = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(s.animFrameId);
      if (s.texture) s.texture.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Event handler drag kursor / sentuhan
  const handlePointerDown = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    s.isDragging = true;
    s.hasMoved = false;
    s.dragStartX = clientX;
    s.dragStartY = clientY;
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    const deltaX = clientX - s.dragStartX;
    const deltaY = clientY - s.dragStartY;
    if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
      s.hasMoved = true;
    }

    s.targetYaw -= deltaX * 0.22;
    s.targetPitch += deltaY * 0.22;
    s.targetPitch = Math.max(-85, Math.min(85, s.targetPitch));

    s.dragStartX = clientX;
    s.dragStartY = clientY;
  };

  const handlePointerUp = () => {
    const s = stateRef.current;
    s.isDragging = false;
    if (!s.hasMoved && onCanvasClick) {
      onCanvasClick();
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={(e) => handlePointerDown(e.clientX, e.clientY)}
      onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
      onMouseUp={handlePointerUp}
      onTouchStart={(e) => {
        if (e.touches.length === 1) {
          handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchMove={(e) => {
        if (e.touches.length === 1) {
          handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchEnd={handlePointerUp}
      className="w-full h-full relative select-none cursor-grab active:cursor-grabbing overflow-hidden bg-slate-900"
    >
      {/* Loading Indicator saat ganti tekstur */}
      {isLoadingTexture && (
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex flex-col items-center justify-center text-white z-10 pointer-events-none">
          <div className="w-8 h-8 rounded-full border-3 border-blue-400/30 border-t-[#3D77EE] animate-spin mb-2" />
          <span className="text-xs font-semibold text-slate-200">Memuat panorama 360°...</span>
        </div>
      )}
    </div>
  );
}
