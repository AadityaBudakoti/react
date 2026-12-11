import { Component, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Bounds, Center, OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MEDIA } from "@aadi-ui/core";
import { Button, useMedia, useReducedMotion, useWebGL, cx } from "@aadi-ui/react";
import { useVisible } from "../utils";
import "./model-viewer.css";

export interface ModelViewerProps {
  /** URL of a .glb / .gltf file (same-origin, or served with CORS headers). */
  src: string;
  /** Required: describes the object for people who cannot see it. */
  alt: string;
  /** Image shown before load, on error, and where WebGL is unavailable. */
  poster?: string;
  /** Slow turntable. Pauses while the user drags; off under reduced motion. */
  autoRotate?: boolean;
  /** Set true only if your model uses Draco compression (fetches a decoder). */
  draco?: boolean;
  /** Viewer height in px. */
  height?: number;
  /** Extra class on the root element. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
}

/**
 * Drop-in 3D product viewer: drag to orbit, scroll/pinch to zoom, with keyboard
 * buttons, a loading indicator, and fallbacks for load errors and missing WebGL.
 */
export function ModelViewer({ src, alt, poster, autoRotate = true, draco = false, height = 420, className, style }: ModelViewerProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const touch = useMedia(MEDIA.noHover);
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  // Typed structurally: avoids a direct dependency on three-stdlib's types.
  const controls = useRef<{ getAzimuthalAngle(): number; setAzimuthalAngle(a: number): void; update(): void; reset(): void } | null>(null);
  const [interacting, setInteracting] = useState(false);
  // On touch screens a one-finger drag would rotate the model instead of scrolling the page.
  // So touch users tap first to "pick up" the model (like embedded maps do).
  const [engaged, setEngaged] = useState(!touch);
  const [error, setError] = useState<Error | null>(null);
  const resumeTimer = useRef(0);

  useEffect(() => setEngaged(!touch), [touch]);
  useEffect(() => setError(null), [src]);

  // Tapping anywhere outside releases the model so the page scrolls again.
  useEffect(() => {
    if (!touch || !engaged) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setEngaged(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [touch, engaged]);

  const spin = autoRotate && !reduced && !interacting;
  const rotateBy = (rad: number) => {
    const c = controls.current;
    if (!c) return;
    c.setAzimuthalAngle(c.getAzimuthalAngle() + rad);
    c.update();
  };

  const fallback = (message?: string) => (
    <div className="lk-model__fallback">
      {poster ? <img src={poster} alt={alt} /> : <span className="lk-model__placeholder" aria-hidden="true" />}
      {message && <p role="status">{message}</p>}
    </div>
  );

  return (
    <figure ref={wrap} className={cx("lk-model", className)} style={{ ...style, height }}>
      {!webgl ? (
        fallback(poster ? undefined : alt)
      ) : error ? (
        fallback("This 3D model could not be loaded.")
      ) : (
        <>
          <ErrorBoundary onError={setError}>
            <Canvas
              role="img"
              aria-label={alt}
              frameloop={!visible ? "never" : spin ? "always" : "demand"}
              dpr={[1, 2]}
              camera={{ position: [2.6, 1.6, 3.2], fov: 35 }}
              gl={{ antialias: true, powerPreference: "high-performance" }}
              style={{ touchAction: engaged ? "none" : "pan-y" }}
            >
              <Studio />
              <Suspense fallback={null}>
                <Bounds fit clip observe margin={1.6}>
                  <Center>
                    <Model src={src} draco={draco} />
                  </Center>
                </Bounds>
              </Suspense>
              <OrbitControls
                ref={controls as never}
                makeDefault
                enabled={engaged}
                enablePan={false}
                enableDamping={!reduced}
                autoRotate={spin}
                autoRotateSpeed={0.8}
                minPolarAngle={0.2}
                maxPolarAngle={Math.PI / 2 + 0.25}
                onStart={() => {
                  window.clearTimeout(resumeTimer.current);
                  setInteracting(true);
                }}
                onEnd={() => {
                  // Resume the turntable a few seconds after the user lets go.
                  resumeTimer.current = window.setTimeout(() => setInteracting(false), 3000);
                }}
              />
            </Canvas>
          </ErrorBoundary>
          <Progress />
          {!engaged && (
            <button type="button" className="lk-model__engage" onClick={() => setEngaged(true)}>
              <span className="lk-glass">Tap to rotate</span>
            </button>
          )}
          <div className="lk-model__controls">
            <Button variant="glass" size="sm" iconOnly aria-label="Rotate left" magnetic={false} onClick={() => rotateBy(-Math.PI / 6)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
            </Button>
            <Button variant="glass" size="sm" iconOnly aria-label="Rotate right" magnetic={false} onClick={() => rotateBy(Math.PI / 6)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
            </Button>
            <Button variant="glass" size="sm" magnetic={false} onClick={() => controls.current?.reset()}>
              Reset view
            </Button>
          </div>
        </>
      )}
      <figcaption className="lk-sr-only">{alt}</figcaption>
    </figure>
  );
}

function Model({ src, draco }: { src: string; draco: boolean }) {
  const gltf = useGLTF(src, draco);
  return <primitive object={gltf.scene} />;
}

/** Studio lighting generated in code: no HDR download, works offline. */
function Studio() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      room.traverse((o) => {
        const m = o as import("three").Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as import("three").Material | undefined;
        mat?.dispose?.();
      });
    };
  }, [gl, scene]);
  return null;
}

/**
 * Loading bar as normal DOM over the canvas (not drei <Html> inside Suspense, which
 * fights React over its node when the fallback unmounts). Also reachable by screen readers.
 */
function Progress() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="lk-model__loading">
      <div
        className="lk-model__progress lk-glass"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Loading 3D model"
      >
        <span style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode; onError: (e: Error) => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
