/**
 * SkillRackScene — the toolkit as a 3D equipment rack.
 *
 * Three columns (one per skill group), one slim module per tool. The rack
 * holds a still three-quarter pose and only eases when the tab changes.
 * Hovering a module slides it out a little; selecting one pulls it out to the
 * camera, turns it into a technical drawing (dimension lines, crop marks, a
 * figure tag) and runs a leader line to the panel, while the rest of the rack
 * drops to faint outlines.
 *
 * Drawn unlit, in the same blueprint palette as MethodScene: navy bodies, sky
 * edges, saffron for the thing in focus. 23 modules is small enough that plain
 * meshes are cheaper to maintain than instancing, and the loop only runs while
 * the section is on screen (frameloop is driven by the parent).
 */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import {
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Line,
  PerspectiveCamera,
  CanvasTexture,
  Color,
  EdgesGeometry,
  Group,
  LinearFilter,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';

export type RackTool = { name: string; column: number; row: number; index: number };

type Props = {
  tools: RackTool[];
  columns: number;
  /** Column header text, one per column. */
  labels: string[];
  activeColumn: number;
  selected: number | null;
  onSelect: (index: number | null) => void;
  onHover: (index: number | null) => void;
  still: boolean;
};

/* ---- layout, in scene units ---- */
const MOD = { w: 2.1, h: 0.34, d: 1.25 };
const PITCH = 0.44;
const COL_GAP = 2.6;
const NAVY = new Color('#0c2a5c');
const NAVY_HI = new Color('#12407f');
const SKY = new Color('#a9d6ff');
const BLUE = new Color('#3d8bff');
const POP = new Color('#ff9e1b');

const damp = (current: number, target: number, rate: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

/** Mono label for a module face, redrawn once the webfont is ready. */
function makeLabel(tool: RackTool) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 166;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const draw = () => {
    const g = canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = 'rgba(169, 214, 255, 0.55)';
    g.font = '500 40px "JetBrains Mono", ui-monospace, monospace';
    g.textBaseline = 'middle';
    g.fillText(String(tool.row + 1).padStart(2, '0'), 44, canvas.height / 2);
    g.fillStyle = '#eaf4ff';
    g.font = '500 52px "JetBrains Mono", ui-monospace, monospace';
    let label = tool.name.toUpperCase();
    const max = canvas.width - 250;
    while (g.measureText(label).width > max && label.length > 4) label = `${label.slice(0, -2)}…`;
    g.fillText(label, 140, canvas.height / 2 + 2);
    texture.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw).catch(() => undefined);
  return texture;
}

type ModuleParts = {
  root: Group;
  body: MeshBasicMaterial;
  edges: LineBasicMaterial;
  face: MeshBasicMaterial;
  light: MeshBasicMaterial;
  rack: Vector3;
  hover: number;
  focus: number;
  dim: number;
  ghost: number;
};

/** Single-line mono text on a canvas texture. */
function drawText(texture: CanvasTexture, text: string, px: number, color: string) {
  const canvas = texture.image as HTMLCanvasElement;
  const paint = () => {
    const g = canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = color;
    g.font = `500 ${px}px "JetBrains Mono", ui-monospace, monospace`;
    g.textBaseline = 'middle';
    g.fillText(text.toUpperCase(), 4, canvas.height / 2);
    texture.needsUpdate = true;
  };
  paint();
  document.fonts?.ready.then(paint).catch(() => undefined);
}

function makeText(text: string, w: number, h: number, px: number, color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  drawText(texture, text, px, color);
  return texture;
}

/** The rack's resting turn: a calm three-quarter view. */
const BASE_YAW = -0.2;

/**
 * Blueprint marks around a module, in its local space on the front plane.
 * Segment order is the draw order: extension lines, the width dimension,
 * the height dimension, then crop marks at the lower corners.
 */
const BLUEPRINT = (() => {
  const { w, h, d } = MOD;
  const z = d / 2 + 0.01;
  const L = -w / 2;
  const R = w / 2;
  const T = h / 2;
  const B = -h / 2;
  const dimY = T + 0.17;
  const dimX = R + 0.17;
  const k = 0.035; // dimension tick half-size
  const c = 0.1; // crop mark length
  const o = 0.07; // crop mark offset
  const s: number[] = [
    // top extension lines
    L, T + 0.04, L, dimY + 0.05,
    R, T + 0.04, R, dimY + 0.05,
    // width dimension and slash ticks
    L, dimY, R, dimY,
    L - k, dimY - k, L + k, dimY + k,
    R - k, dimY - k, R + k, dimY + k,
    // right extension lines
    R + 0.04, T, dimX + 0.05, T,
    R + 0.04, B, dimX + 0.05, B,
    // height dimension and slash ticks
    dimX, B, dimX, T,
    dimX - k, T - k, dimX + k, T + k,
    dimX - k, B - k, dimX + k, B + k,
    // crop marks, lower corners
    L - o, B - o, L - o + c, B - o,
    L - o, B - o, L - o, B - o + c,
    R + o, B - o, R + o - c, B - o,
    R + o, B - o, R + o, B - o + c,
  ];
  const out = new Float32Array((s.length / 2) * 3);
  for (let i = 0; i < s.length / 2; i++) {
    out[i * 3] = s[i * 2];
    out[i * 3 + 1] = s[i * 2 + 1];
    out[i * 3 + 2] = z;
  }
  return out;
})();

const tmpA = new Vector3();
const tmpV = new Vector3();
const tmpQ = new Quaternion();
const facing = new Quaternion();
const IDENTITY = new Quaternion();

function Rack({ tools, columns, labels, activeColumn, selected, onSelect, onHover, still }: Props) {
  const rig = useRef<Group>(null);
  const hovered = useRef<number | null>(null);
  const { viewport } = useThree();

  const shared = useMemo(() => {
    const body = new BoxGeometry(MOD.w, MOD.h, MOD.d);
    return {
      body,
      edges: new EdgesGeometry(body),
      face: new PlaneGeometry(MOD.w * 0.92, MOD.h * 0.8),
      light: new PlaneGeometry(0.07, 0.07),
    };
  }, []);

  const columnX = useMemo(
    () => Array.from({ length: columns }, (_, c) => (c - (columns - 1) / 2) * COL_GAP),
    [columns],
  );

  const columnHeights = useMemo(() => {
    const counts = new Array(columns).fill(0);
    tools.forEach((tool) => (counts[tool.column] = Math.max(counts[tool.column], tool.row + 1)));
    return counts as number[];
  }, [tools, columns]);

  // Build every module once. Materials are per module so each can fade alone.
  const modules = useMemo<ModuleParts[]>(
    () =>
      tools.map((tool) => {
        const root = new Group();
        const body = new MeshBasicMaterial({ color: NAVY.clone(), transparent: true, opacity: 0.92 });
        const edges = new LineBasicMaterial({ color: SKY.clone(), transparent: true, opacity: 0.42 });
        const face = new MeshBasicMaterial({ map: makeLabel(tool), transparent: true, depthWrite: false });
        const light = new MeshBasicMaterial({ color: BLUE.clone(), transparent: true });

        const bodyMesh = new Mesh(shared.body, body);
        root.userData.index = tool.index;
        const edgeLines = new LineSegments(shared.edges, edges);
        // Only the solid body is a hit target; lines and decals are not.
        edgeLines.raycast = () => undefined;
        const faceMesh = new Mesh(shared.face, face);
        faceMesh.position.set(-0.05, 0, MOD.d / 2 + 0.002);
        const lightMesh = new Mesh(shared.light, light);
        lightMesh.position.set(MOD.w / 2 - 0.16, 0, MOD.d / 2 + 0.004);
        faceMesh.raycast = () => undefined;
        lightMesh.raycast = () => undefined;
        root.add(bodyMesh, edgeLines, faceMesh, lightMesh);

        const count = columnHeights[tool.column];
        const y = ((count - 1) / 2 - tool.row) * PITCH;
        const rack = new Vector3(columnX[tool.column], y, 0);
        root.position.copy(rack);
        return { root, body, edges, face, light, rack, hover: 0, focus: 0, dim: 0, ghost: 0 };
      }),
    [tools, shared, columnX, columnHeights],
  );

  // Column frames: a box outline per column plus two rails, drawn once.
  const frames = useMemo(
    () =>
      columnX.map((x, c) => {
        const h = columnHeights[c] * PITCH + 0.36;
        const geometry = new EdgesGeometry(new BoxGeometry(MOD.w + 0.26, h, MOD.d + 0.24));
        const material = new LineBasicMaterial({ color: SKY.clone(), transparent: true, opacity: 0.2 });
        const lines = new LineSegments(geometry, material);
        lines.position.set(x, 0, -0.02);
        return { lines, material };
      }),
    [columnX, columnHeights],
  );

  useEffect(
    () => () => {
      shared.body.dispose();
      shared.edges.dispose();
      shared.face.dispose();
      shared.light.dispose();
      modules.forEach((m) => {
        m.body.dispose();
        m.edges.dispose();
        m.face.map?.dispose();
        m.face.dispose();
        m.light.dispose();
      });
      frames.forEach((f) => {
        f.lines.geometry.dispose();
        f.material.dispose();
      });
    },
    [shared, modules, frames],
  );

  // Column headers above each frame.
  const headers = useMemo(
    () =>
      columnX.map((x, c) => {
        const material = new MeshBasicMaterial({
          map: makeText(`${String(c + 1).padStart(2, '0')} — ${labels[c] ?? ''}`, 1024, 72, 40, 'rgba(169, 214, 255, 1)'),
          transparent: true,
          depthWrite: false,
          opacity: 0.4,
        });
        const mesh = new Mesh(new PlaneGeometry(MOD.w + 0.26, (MOD.w + 0.26) * (72 / 1024)), material);
        mesh.raycast = () => undefined;
        mesh.position.set(x, (columnHeights[c] * PITCH + 0.36) / 2 + 0.22, (MOD.d + 0.24) / 2);
        return { mesh, material };
      }),
    [columnX, columnHeights, labels],
  );

  // Blueprint overlay for the pulled module: dimension lines, crop marks and
  // a figure tag, drawn in the module's own space so they travel with it.
  const blueprint = useMemo(() => {
    const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(BLUEPRINT, 3));
    const material = new LineBasicMaterial({ color: SKY.clone(), transparent: true, opacity: 0 });
    const lines = new LineSegments(geometry, material);
    lines.raycast = () => undefined;
    const tagCanvas = makeText('', 1024, 64, 34, 'rgba(255, 158, 27, 1)');
    const tagMaterial = new MeshBasicMaterial({ map: tagCanvas, transparent: true, depthWrite: false, opacity: 0 });
    const tag = new Mesh(new PlaneGeometry(1.6, 1.6 * (64 / 1024)), tagMaterial);
    tag.raycast = () => undefined;
    tag.position.set(-MOD.w / 2 + 0.8, MOD.h / 2 + 0.3, MOD.d / 2);
    const group = new Group();
    group.add(lines, tag);
    return { group, geometry, material, tag, tagMaterial, count: BLUEPRINT.length / 3 };
  }, []);

  // Leader from the pulled module to the panel (wide screens only).
  const leader = useMemo(() => {
    const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(new Float32Array(9), 3));
    const material = new LineBasicMaterial({ color: POP.clone(), transparent: true, opacity: 0 });
    const line = new Line(geometry, material);
    line.frustumCulled = false;
    line.raycast = () => undefined;
    const dotMaterial = new MeshBasicMaterial({ color: POP.clone(), transparent: true, opacity: 0 });
    const dot = new Mesh(new PlaneGeometry(0.06, 0.06), dotMaterial);
    dot.raycast = () => undefined;
    return { line, geometry, material, dot, dotMaterial };
  }, []);

  useEffect(
    () => () => {
      headers.forEach((h) => {
        h.mesh.geometry.dispose();
        h.material.map?.dispose();
        h.material.dispose();
      });
      blueprint.geometry.dispose();
      blueprint.material.dispose();
      blueprint.tag.geometry.dispose();
      blueprint.tagMaterial.map?.dispose();
      blueprint.tagMaterial.dispose();
      leader.geometry.dispose();
      leader.material.dispose();
      leader.dot.geometry.dispose();
      leader.dotMaterial.dispose();
    },
    [headers, blueprint, leader],
  );

  const shift = useRef(0);
  const yaw = useRef(BASE_YAW);
  const bpOwner = useRef<number | null>(null);
  const { size, camera } = useThree();

  useFrame((state, dt) => {
    const g = rig.current;
    if (!g) return;
    const t = still ? 0 : state.clock.elapsedTime;
    const narrow = viewport.width < COL_GAP * columns + 0.6;
    const focusing = selected !== null;
    const rate = still ? 60 : 6;

    // The rack holds one calm three-quarter pose. Only a tab change moves it:
    // wide screens ease toward the active column, narrow ones centre it.
    const targetShift = -columnX[activeColumn] * (narrow ? 1 : 0.16);
    const targetYaw = BASE_YAW - columnX[activeColumn] * 0.04;
    shift.current = damp(shift.current, targetShift, rate * 0.7, dt);
    yaw.current = damp(yaw.current, targetYaw, rate * 0.5, dt);
    g.position.x = shift.current;
    g.rotation.set(0.08, yaw.current, 0);
    g.updateMatrixWorld();

    // Where a pulled module sits, in world space: left of the panel on wide
    // screens, above the sheet on narrow ones.
    // z 2.2 with a 1.15 scale reads as "pulled out toward you" without the
    // perspective blowing it past the frame (3.2 / 1.75 clipped at both widths).
    const focusWorld = narrow
      ? tmpV.set(-0.08, viewport.height * 0.235, 2.2)
      : tmpV.set(-viewport.width * 0.22, 0.1, 2.2);
    const focusLocal = g.worldToLocal(focusWorld.clone());
    // On narrow screens, cap the scale so the module fits ~84% of the width
    // visible at its depth (camera sits at z 9).
    const focusScale = narrow
      ? Math.min(1.15, (0.74 * viewport.width * (9 - focusWorld.z)) / 9 / MOD.w)
      : 1.15;
    // Face the camera regardless of the rig's turn, with a slight angle so it
    // still reads as an object, not a sticker.
    g.getWorldQuaternion(tmpQ).invert();
    facing.setFromAxisAngle(new Vector3(0, 1, 0), narrow ? 0.18 : 0.38).premultiply(tmpQ);

    modules.forEach((m, i) => {
      const tool = tools[i];
      const isSel = selected === i;
      const isHover = hovered.current === i && !focusing;
      const inActive = tool.column === activeColumn;

      m.hover = damp(m.hover, isHover ? 1 : 0, 14, dt);
      m.focus = damp(m.focus, isSel ? 1 : 0, still ? 60 : 5.2, dt);
      m.dim = damp(m.dim, inActive ? 0 : 0.45, 6, dt);
      m.ghost = damp(m.ghost, focusing && !isSel ? 1 : 0, 6, dt);

      // Rack pose with the hover pull-out, blended toward the focus pose.
      const f = m.focus;
      const ease = f * f * (3 - 2 * f);
      m.root.position.set(
        m.rack.x,
        m.rack.y,
        m.rack.z + m.hover * 0.32,
      );
      if (f > 0.001) {
        // Out of the slot first, then across to the camera.
        const out = Math.min(1, f * 2.4);
        m.root.position.z += out * (MOD.d + 0.25);
        m.root.position.lerp(focusLocal, Math.max(0, (f - 0.25) / 0.75) ** 1.4);
        m.root.quaternion.slerpQuaternions(IDENTITY, facing, ease);
        m.root.scale.setScalar(1 + ease * (focusScale - 1));
      } else {
        m.root.quaternion.identity();
        m.root.scale.setScalar(1);
      }

      // While a module is out, the rest of the rack drops to outlines: the
      // bodies nearly vanish, the edges stay as a faint drawing.
      const ghost = m.ghost;
      const fade = 1 - m.dim * 0.82;
      m.body.color.copy(NAVY).lerp(NAVY_HI, Math.max(m.hover, f));
      // The pulled module becomes a technical drawing: its shell thins out.
      m.body.opacity = 0.92 * fade * (1 - ghost * 0.9) * (1 - f * 0.55);
      m.edges.color.copy(SKY).lerp(POP, f);
      m.edges.opacity = (0.42 + m.hover * 0.45 + f * 0.5) * fade * (1 - ghost * 0.6);
      m.face.opacity = fade * (1 - ghost * 0.8);
      m.light.color.copy(inActive ? POP : BLUE).lerp(POP, Math.max(f, m.hover));
      // The status light breathes on the active column only.
      const pulse = inActive && !still ? 0.75 + Math.sin(t * 2.2 + i) * 0.25 : 0.55;
      m.light.opacity = Math.max(pulse, f, m.hover) * fade * (1 - ghost * 0.8);
    });

    frames.forEach((fr, c) => {
      const target = focusing ? 0.1 : c === activeColumn ? 0.32 : 0.14;
      fr.material.opacity = damp(fr.material.opacity, target, 6, dt);
    });
    headers.forEach((h, c) => {
      const target = focusing ? 0.12 : c === activeColumn ? 0.95 : 0.35;
      h.material.opacity = damp(h.material.opacity, target, 6, dt);
    });

    // Blueprint overlay follows the selected module, and stays on the last
    // one while it slides home so it can retract.
    if (selected !== null && bpOwner.current !== selected) {
      bpOwner.current = selected;
      modules[selected].root.add(blueprint.group);
      const tool = tools[selected];
      drawText(
        blueprint.tagMaterial.map as CanvasTexture,
        `FIG. 06.${String(tool.index + 1).padStart(2, '0')}  /  ${(labels[tool.column] ?? '').toUpperCase()}`,
        34,
        'rgba(255, 158, 27, 1)',
      );
    }
    const owner = bpOwner.current;
    const of = owner !== null ? modules[owner].focus : 0;
    // Lines draw in, segment by segment, once the module has left the slot.
    const draw = still ? (selected !== null ? 1 : 0) : Math.min(1, Math.max(0, (of - 0.55) / 0.38));
    blueprint.geometry.setDrawRange(0, Math.round((draw * blueprint.count) / 2) * 2);
    blueprint.material.opacity = 0.85 * Math.min(1, draw * 1.6);
    blueprint.tagMaterial.opacity = Math.max(0, draw * 1.4 - 0.4);
    blueprint.group.visible = draw > 0.001;
    if (owner !== null && draw <= 0.001 && selected === null) {
      blueprint.group.removeFromParent();
      bpOwner.current = null;
    }

    // Leader to the panel's left edge, drawn after the dimensions.
    const reach = narrow || owner === null ? 0 : still ? (selected !== null ? 1 : 0) : Math.min(1, Math.max(0, (of - 0.72) / 0.26));
    leader.line.visible = leader.dot.visible = reach > 0.001;
    if (reach > 0.001 && owner !== null) {
      const root = modules[owner].root;
      const start = root.localToWorld(tmpA.set(MOD.w / 2 + 0.06, 0, MOD.d / 2));
      // Panel left edge in px (mirrors .rack-panel: right clamp(16,2vw,28), width min(640, 52%)).
      const right = Math.min(28, Math.max(16, window.innerWidth * 0.02));
      const leftPx = size.width - right - Math.min(640, size.width * 0.52);
      const dist = (camera.position.z - start.z);
      const fov = ((camera as PerspectiveCamera).fov * Math.PI) / 180;
      const visW = 2 * dist * Math.tan(fov / 2) * (size.width / size.height);
      const endX = (leftPx / size.width - 0.5) * visW - 0.02;
      const elbowX = start.x + 0.22;
      const pos = leader.geometry.attributes.position as Float32BufferAttribute;
      // start → short run out → across to the panel, revealed by `reach`.
      const x1 = start.x + (elbowX - start.x) * Math.min(1, reach * 3);
      const x2 = elbowX + (endX - elbowX) * Math.max(0, (reach - 0.33) / 0.67);
      pos.setXYZ(0, start.x, start.y, start.z);
      pos.setXYZ(1, x1, start.y, start.z);
      pos.setXYZ(2, Math.max(x1, x2), start.y, start.z);
      pos.needsUpdate = true;
      leader.material.opacity = 0.9 * Math.min(1, reach * 2);
      leader.dot.position.set(Math.max(x1, x2), start.y, start.z);
      leader.dotMaterial.opacity = reach >= 0.98 ? 1 : 0;
    }
  });

  const over = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const index = event.eventObject.userData.index as number | undefined;
    if (index === undefined || hovered.current === index) return;
    hovered.current = index;
    onHover(index);
  };
  const out = (event: ThreeEvent<PointerEvent>) => {
    const index = event.eventObject.userData.index as number | undefined;
    if (hovered.current !== index) return;
    hovered.current = null;
    onHover(null);
  };
  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const index = event.eventObject.userData.index as number | undefined;
    if (index === undefined) return;
    onSelect(selected === index ? null : index);
  };

  return (
    <>
    <primitive object={leader.line} />
    <primitive object={leader.dot} />
    <group ref={rig}>
      {frames.map((f, c) => (
        <primitive key={`frame-${c}`} object={f.lines} />
      ))}
      {headers.map((h, c) => (
        <primitive key={`header-${c}`} object={h.mesh} />
      ))}
      {modules.map((m, i) => (
        <primitive
          key={tools[i].name}
          object={m.root}
          onPointerOver={over}
          onPointerOut={out}
          onClick={click}
        />
      ))}
    </group>
    </>
  );
}

export default function SkillRackScene({ active, ...props }: Props & { active: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.2, 9], fov: 34 }}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
      onPointerMissed={() => props.selected !== null && props.onSelect(null)}
      aria-hidden="true"
    >
      <Rack {...props} />
    </Canvas>
  );
}
