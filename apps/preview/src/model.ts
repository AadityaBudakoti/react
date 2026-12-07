import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

/**
 * Builds a small "product" in code and exports it as a real .glb, so the Model Viewer
 * is exercised through its normal file-loading path (no network needed for the preview).
 */
export async function makeDemoModelUrl(): Promise<string> {
  const g = new Group();
  const body = new MeshPhysicalMaterial({ color: "#e8e8ed", roughness: 0.35, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15 });
  const mesh = new MeshPhysicalMaterial({ color: "#2b2b30", roughness: 0.85 });
  const accent = new MeshPhysicalMaterial({ color: "#0070ee", roughness: 0.25, metalness: 0.3, clearcoat: 1 });

  const shell = new Mesh(new CylinderGeometry(0.62, 0.62, 1.5, 96, 1), body);
  const top = new Mesh(new SphereGeometry(0.62, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), body);
  top.position.y = 0.75;
  top.scale.y = 0.35;
  const grille = new Mesh(new CylinderGeometry(0.625, 0.625, 1.1, 96, 1, true), mesh);
  grille.position.y = -0.1;
  const ring = new Mesh(new TorusGeometry(0.42, 0.035, 24, 96), accent);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.97;
  g.add(shell, top, grille, ring);

  const exporter = new GLTFExporter();
  const glb = (await exporter.parseAsync(g, { binary: true })) as ArrayBuffer;
  g.traverse((o) => {
    if (o instanceof Mesh) o.geometry.dispose();
  });
  [body, mesh, accent].forEach((m) => m.dispose());
  return URL.createObjectURL(new Blob([glb], { type: "model/gltf-binary" }));
}
