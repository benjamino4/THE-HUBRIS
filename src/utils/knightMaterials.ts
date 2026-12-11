import * as THREE from 'three';

export interface KnightPbrSpecs {
  obsidianArmor: {
    colorHex: string;
    metalness: number;
    roughness: number;
    clearcoat: number;
    clearcoatRoughness: number;
    bumpScale: number;
    envMapIntensity: number;
  };
  crimsonFissures: {
    emissiveHex: string;
    emissiveIntensity: number;
  };
  greatswordBlade: {
    colorHex: string;
    metalness: number;
    roughness: number;
    clearcoat: number;
    anisotropy: number;
    runeEmissiveHex: string;
    runeEmissiveIntensity: number;
  };
  tatteredCape: {
    colorHex: string;
    metalness: number;
    roughness: number;
    sheen: number;
    sheenColorHex: string;
    sheenRoughness: number;
    alphaTest: number;
  };
}

export const KNIGHT_PBR_SPECS: KnightPbrSpecs = {
  obsidianArmor: {
    colorHex: '#343b4f',
    metalness: 0.9,
    roughness: 0.25,
    clearcoat: 0.48,
    clearcoatRoughness: 0.18,
    bumpScale: 0.032,
    envMapIntensity: 1.85,
  },
  crimsonFissures: {
    emissiveHex: '#ff1f3d',
    emissiveIntensity: 2.5,
  },
  greatswordBlade: {
    colorHex: '#434d66',
    metalness: 0.95,
    roughness: 0.18,
    clearcoat: 0.62,
    anisotropy: 0.82,
    runeEmissiveHex: '#ff2b4a',
    runeEmissiveIntensity: 2.75,
  },
  tatteredCape: {
    colorHex: '#230a15',
    metalness: 0.08,
    roughness: 0.84,
    sheen: 0.88,
    sheenColorHex: '#9f1239',
    sheenRoughness: 0.52,
    alphaTest: 0.42,
  },
};

export interface StudioLightSpec {
  coldCyanRim: {
    color: string;
    intensity: number;
    position: [number, number, number];
  };
  warmCrimsonUnderglow: {
    color: string;
    intensity: number;
    distance: number;
    position: [number, number, number];
  };
  keyLight: {
    color: string;
    intensity: number;
    position: [number, number, number];
  };
  hemisphereFill: {
    skyColor: string;
    groundColor: string;
    intensity: number;
  };
}

export const STUDIO_LIGHT_RIG: StudioLightSpec = {
  coldCyanRim: {
    color: '#22d3ee',
    intensity: 5.6,
    position: [3.6, 2.5, -2.4],
  },
  warmCrimsonUnderglow: {
    color: '#ff2442',
    intensity: 5.2,
    distance: 6.5,
    position: [0.95, -1.2, 1.45],
  },
  keyLight: {
    color: '#e0f2fe',
    intensity: 2.8,
    position: [-2.8, 4.4, 3.8],
  },
  hemisphereFill: {
    skyColor: '#7dd3fc',
    groundColor: '#3b0a18',
    intensity: 0.95,
  },
};

export function isSoftwareWebGLRenderer(rendererString: string): boolean {
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);
}

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoftwareWebGLRenderer(gpu);
  } catch {
    return false;
  }
}

export interface CapeWaveOffset {
  dx: number;
  dy: number;
  dz: number;
}

/**
 * Computes cloth displacement for a cape vertex whose normalized height ratio v
 * runs from 1.0 (shoulder collar pin) down to 0.0 (tattered bottom hem).
 */
export function computeCapeClothVertexOffset(
  u: number,
  v: number,
  timeSeconds: number
): CapeWaveOffset {
  const clampedV = Math.max(0, Math.min(1, v));
  const pinMask = clampedV >= 0.985 ? 0 : Math.pow(1 - clampedV, 1.48);
  if (pinMask <= 0) {
    return { dx: 0, dy: 0, dz: 0 };
  }

  const wavePrimary = Math.sin(u * 4.4 + timeSeconds * 2.7 + (1 - clampedV) * 5.2);
  const waveSecondary = Math.cos(u * 7.5 - timeSeconds * 3.6 + (1 - clampedV) * 7.8);
  const gustBillow = Math.sin(timeSeconds * 1.45 + (1 - clampedV) * 2.6);

  const dz =
    pinMask * (-0.16 - 0.14 * wavePrimary - 0.075 * waveSecondary - 0.06 * gustBillow);
  const dx = pinMask * (0.08 * waveSecondary + 0.05 * Math.sin(timeSeconds * 1.9 + u * 3.1));
  const dy = pinMask * 0.025 * Math.abs(wavePrimary);

  return { dx, dy, dz };
}

/**
 * Updates cape BufferGeometry positions in place using pre-stored rest positions
 * and UV coordinates so zero temporary Vector3 allocations occur per frame.
 */
export function updateCapeClothVertices(
  geometry: THREE.BufferGeometry,
  restPositions: Float32Array,
  timeSeconds: number
): void {
  const posAttr = geometry.attributes.position as THREE.BufferAttribute | undefined;
  const uvAttr = geometry.attributes.uv as THREE.BufferAttribute | undefined;
  if (!posAttr || !uvAttr) return;

  const array = posAttr.array as Float32Array;
  const count = posAttr.count;
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const u = uvAttr.getX(i);
    const v = uvAttr.getY(i);
    const clampedV = Math.max(0, Math.min(1, v));
    const pinMask = clampedV >= 0.985 ? 0 : Math.pow(1 - clampedV, 1.48);

    if (pinMask <= 0) {
      array[i3] = restPositions[i3];
      array[i3 + 1] = restPositions[i3 + 1];
      array[i3 + 2] = restPositions[i3 + 2];
      continue;
    }

    const wavePrimary = Math.sin(u * 4.4 + timeSeconds * 2.7 + (1 - clampedV) * 5.2);
    const waveSecondary = Math.cos(u * 7.5 - timeSeconds * 3.6 + (1 - clampedV) * 7.8);
    const gustBillow = Math.sin(timeSeconds * 1.45 + (1 - clampedV) * 2.6);

    array[i3] =
      restPositions[i3] +
      pinMask * (0.08 * waveSecondary + 0.05 * Math.sin(timeSeconds * 1.9 + u * 3.1));
    array[i3 + 1] = restPositions[i3 + 1] + pinMask * 0.025 * Math.abs(wavePrimary);
    array[i3 + 2] =
      restPositions[i3 + 2] +
      pinMask * (-0.16 - 0.14 * wavePrimary - 0.075 * waveSecondary - 0.06 * gustBillow);
  }

  posAttr.needsUpdate = true;
  geometry.computeVertexNormals();
}

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export interface ObsidianTextureSet {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveCracksMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createObsidianSteelTextureSet(maxAnisotropy = 4): ObsidianTextureSet {
  const size = 512;
  const rng = createSeededRng(10923);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const crackCanvas = document.createElement('canvas');
  crackCanvas.width = size;
  crackCanvas.height = size;
  const cCtx = crackCanvas.getContext('2d')!;

  // Base forged obsidian plate (sleek dark steel tone so metallic reflections shine)
  aCtx.fillStyle = '#2b3144';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#3c3c3c'; // Calibrated base roughness around ~0.24-0.28
  rCtx.fillRect(0, 0, size, size);

  cCtx.fillStyle = '#000000';
  cCtx.fillRect(0, 0, size, size);

  // Subtle hammered steel tonal patches
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 8 + rng() * 26;
    const tone = Math.floor(34 + rng() * 24);
    aCtx.fillStyle = `rgba(${tone}, ${tone + 5}, ${tone + 18}, 0.2)`;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const bTone = Math.floor(112 + rng() * 38);
    bCtx.fillStyle = `rgba(${bTone}, ${bTone}, ${bTone}, 0.14)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rTone = Math.floor(42 + rng() * 38);
    rCtx.fillStyle = `rgba(${rTone}, ${rTone}, ${rTone}, 0.22)`;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Crisp battle scratches & micro-gouges across dark steel
  for (let i = 0; i < 260; i++) {
    const x1 = rng() * size;
    const y1 = rng() * size;
    const len = 16 + rng() * 72;
    const angle = (rng() - 0.5) * 1.3;
    const x2 = x1 + Math.cos(angle) * len;
    const y2 = y1 + Math.sin(angle) * len;

    aCtx.strokeStyle = rng() > 0.3 ? 'rgba(130, 152, 186, 0.36)' : 'rgba(14, 17, 26, 0.42)';
    aCtx.lineWidth = 0.7 + rng() * 1.1;
    aCtx.beginPath();
    aCtx.moveTo(x1, y1);
    aCtx.lineTo(x2, y2);
    aCtx.stroke();

    bCtx.strokeStyle = rng() > 0.3 ? 'rgba(26, 26, 26, 0.72)' : 'rgba(226, 226, 226, 0.42)';
    bCtx.lineWidth = 0.9 + rng() * 1.3;
    bCtx.beginPath();
    bCtx.moveTo(x1, y1);
    bCtx.lineTo(x2, y2);
    bCtx.stroke();

    // Scratches appear slightly rougher in roughness map
    rCtx.strokeStyle = 'rgba(122, 122, 122, 0.4)';
    rCtx.lineWidth = 1.0;
    rCtx.beginPath();
    rCtx.moveTo(x1, y1);
    rCtx.lineTo(x2, y2);
    rCtx.stroke();
  }

  // Focused, razor-sharp glowing crimson fracture veins (never overpowering steel plates)
  const drawCrackBranch = (
    sx: number,
    sy: number,
    dir: number,
    steps: number,
    width: number
  ) => {
    let cx = sx;
    let cy = sy;
    let curAngle = dir;
    for (let s = 0; s < steps; s++) {
      curAngle += (rng() - 0.5) * 0.78;
      const stepLen = 11 + rng() * 15;
      const nx = cx + Math.cos(curAngle) * stepLen;
      const ny = cy + Math.sin(curAngle) * stepLen;

      // Dark carved recess in bump + albedo
      bCtx.strokeStyle = 'rgba(10, 10, 10, 0.92)';
      bCtx.lineWidth = width + 1.8;
      bCtx.beginPath();
      bCtx.moveTo(cx, cy);
      bCtx.lineTo(nx, ny);
      bCtx.stroke();

      aCtx.strokeStyle = 'rgba(8, 3, 6, 0.88)';
      aCtx.lineWidth = width + 1.4;
      aCtx.beginPath();
      aCtx.moveTo(cx, cy);
      aCtx.lineTo(nx, ny);
      aCtx.stroke();

      // Razor-sharp emissive crimson vein + subtle outer glow
      cCtx.strokeStyle = 'rgba(255, 28, 56, 0.34)';
      cCtx.lineWidth = width * 2.1;
      cCtx.lineCap = 'round';
      cCtx.beginPath();
      cCtx.moveTo(cx, cy);
      cCtx.lineTo(nx, ny);
      cCtx.stroke();

      cCtx.strokeStyle = '#ff2846';
      cCtx.lineWidth = Math.max(0.75, width * 0.75);
      cCtx.beginPath();
      cCtx.moveTo(cx, cy);
      cCtx.lineTo(nx, ny);
      cCtx.stroke();

      if (rng() > 0.78 && steps > 3 && width > 0.9) {
        drawCrackBranch(nx, ny, curAngle + (rng() > 0.5 ? 0.65 : -0.65), Math.floor(steps * 0.5), width * 0.65);
      }

      cx = nx;
      cy = ny;
    }
  };

  for (let c = 0; c < 5; c++) {
    drawCrackBranch(
      64 + rng() * (size - 128),
      64 + rng() * (size - 128),
      rng() * Math.PI * 2,
      6 + Math.floor(rng() * 5),
      1.1 + rng() * 0.75
    );
  }

  const configureTex = (canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configureTex(albedoCanvas, true);
  const bumpMap = configureTex(bumpCanvas, false);
  const roughnessMap = configureTex(roughCanvas, false);
  const emissiveCracksMap = configureTex(crackCanvas, true);

  return {
    albedoMap,
    bumpMap,
    roughnessMap,
    emissiveCracksMap,
    dispose: () => {
      albedoMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      emissiveCracksMap.dispose();
    },
  };
}

export interface GreatswordTextureSet {
  bladeMap: THREE.CanvasTexture;
  bladeBumpMap: THREE.CanvasTexture;
  bladeRoughnessMap: THREE.CanvasTexture;
  runeEmissiveMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createGreatswordTextureSet(maxAnisotropy = 4): GreatswordTextureSet {
  const w = 256;
  const h = 1024;
  const rng = createSeededRng(7741);

  const bladeCanvas = document.createElement('canvas');
  bladeCanvas.width = w;
  bladeCanvas.height = h;
  const aCtx = bladeCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const runeCanvas = document.createElement('canvas');
  runeCanvas.width = w;
  runeCanvas.height = h;
  const eCtx = runeCanvas.getContext('2d')!;

  // Folded Damascus obsidian steel blade gradient
  const grad = aCtx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#5d6882');
  grad.addColorStop(0.28, '#262b3b');
  grad.addColorStop(0.5, '#131620');
  grad.addColorStop(0.72, '#262b3b');
  grad.addColorStop(1, '#5d6882');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Sharper polished bevel edges (darker in roughness map), matte central fuller
  const rGrad = rCtx.createLinearGradient(0, 0, w, 0);
  rGrad.addColorStop(0, '#222222');
  rGrad.addColorStop(0.35, '#424242');
  rGrad.addColorStop(0.5, '#5a5a5a');
  rGrad.addColorStop(0.65, '#424242');
  rGrad.addColorStop(1, '#222222');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Diagonal edge nicks & brushed fuller lines
  for (let i = 0; i < 180; i++) {
    const y = rng() * h;
    const x = rng() * w;
    const len = 10 + rng() * 44;
    bCtx.strokeStyle = rng() > 0.5 ? 'rgba(30,30,30,0.55)' : 'rgba(210,210,210,0.3)';
    bCtx.lineWidth = 0.8 + rng() * 0.9;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + (rng() - 0.5) * len, y + (rng() - 0.5) * 14);
    bCtx.stroke();
  }

  // Etched glowing geometric Star Stream runes running down blade center
  eCtx.lineCap = 'round';
  eCtx.lineJoin = 'round';
  const runeCount = 14;
  for (let i = 0; i < runeCount; i++) {
    const cy = 90 + (i / runeCount) * (h - 190);
    const cx = w * 0.5;
    const isCyan = i % 3 === 0;
    const glowColor = isCyan ? '#22d3ee' : '#ff2442';

    // Etch recessed groove in bump map
    bCtx.strokeStyle = '#181818';
    bCtx.lineWidth = 5;
    bCtx.beginPath();
    bCtx.moveTo(cx - 18, cy - 14);
    bCtx.lineTo(cx, cy - 26);
    bCtx.lineTo(cx + 18, cy - 14);
    bCtx.lineTo(cx, cy + 20);
    bCtx.closePath();
    bCtx.stroke();

    // Soft bloom halo + crisp core
    eCtx.strokeStyle = glowColor;
    eCtx.globalAlpha = 0.42;
    eCtx.lineWidth = 7;
    eCtx.beginPath();
    eCtx.moveTo(cx - 18, cy - 12);
    eCtx.lineTo(cx, cy - 26);
    eCtx.lineTo(cx + 18, cy - 12);
    eCtx.lineTo(cx, cy + 20);
    eCtx.closePath();
    eCtx.stroke();

    eCtx.globalAlpha = 1;
    eCtx.lineWidth = 2.6;
    eCtx.beginPath();
    eCtx.moveTo(cx - 18, cy - 12);
    eCtx.lineTo(cx, cy - 26);
    eCtx.lineTo(cx + 18, cy - 12);
    eCtx.lineTo(cx, cy + 20);
    eCtx.moveTo(cx, cy - 26);
    eCtx.lineTo(cx, cy + 24);
    eCtx.stroke();
  }

  const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = maxAnisotropy;
    t.needsUpdate = true;
    return t;
  };

  const bladeMap = makeTex(bladeCanvas, true);
  const bladeBumpMap = makeTex(bumpCanvas, false);
  const bladeRoughnessMap = makeTex(roughCanvas, false);
  const runeEmissiveMap = makeTex(runeCanvas, true);

  return {
    bladeMap,
    bladeBumpMap,
    bladeRoughnessMap,
    runeEmissiveMap,
    dispose: () => {
      bladeMap.dispose();
      bladeBumpMap.dispose();
      bladeRoughnessMap.dispose();
      runeEmissiveMap.dispose();
    },
  };
}

export interface CapeTextureSet {
  clothColorMap: THREE.CanvasTexture;
  clothBumpMap: THREE.CanvasTexture;
  clothAlphaMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCapeClothTextureSet(maxAnisotropy = 4): CapeTextureSet {
  const size = 512;
  const rng = createSeededRng(4051);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  const aCtx = alphaCanvas.getContext('2d')!;

  // Dark crimson-obsidian weathered wool gradient
  const cGrad = cCtx.createLinearGradient(0, 0, 0, size);
  cGrad.addColorStop(0, '#140910');
  cGrad.addColorStop(0.55, '#290c16');
  cGrad.addColorStop(0.88, '#46101c');
  cGrad.addColorStop(1, '#090306');
  cCtx.fillStyle = cGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Cross-hatch fabric weave
  for (let y = 0; y < size; y += 3) {
    bCtx.fillStyle = y % 6 === 0 ? 'rgba(205,205,205,0.16)' : 'rgba(40,40,40,0.18)';
    bCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    bCtx.fillStyle = x % 6 === 0 ? 'rgba(185,185,185,0.14)' : 'rgba(50,50,50,0.16)';
    bCtx.fillRect(x, 0, 1, size);
  }

  // Alpha mask: solid upper cloak, deeply jagged battle-torn tattered tails at bottom
  aCtx.fillStyle = '#ffffff';
  aCtx.fillRect(0, 0, size, size);

  // Carve jagged vertical tears & tattered bottom edge (y near bottom of canvas = bottom of cape)
  aCtx.fillStyle = '#000000';
  aCtx.beginPath();
  aCtx.moveTo(0, size);
  for (let x = 0; x <= size; x += 10) {
    const spike =
      size * 0.72 +
      Math.sin(x * 0.045) * 42 +
      Math.cos(x * 0.13) * 28 +
      (rng() - 0.5) * 34;
    aCtx.lineTo(x, Math.min(size - 4, Math.max(size * 0.58, spike)));
  }
  aCtx.lineTo(size, size);
  aCtx.closePath();
  aCtx.fill();

  // Slashed vertical tears & ember-burn holes in lower third
  for (let t = 0; t < 16; t++) {
    const tx = 24 + rng() * (size - 48);
    const ty = size * (0.48 + rng() * 0.35);
    const rw = 4 + rng() * 14;
    const rh = 24 + rng() * 68;
    aCtx.beginPath();
    aCtx.ellipse(tx, ty, rw * 0.5, rh * 0.5, (rng() - 0.5) * 0.35, 0, Math.PI * 2);
    aCtx.fill();
  }

  const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const clothColorMap = makeTex(colorCanvas, true);
  const clothBumpMap = makeTex(bumpCanvas, false);
  const clothAlphaMap = makeTex(alphaCanvas, false);

  return {
    clothColorMap,
    clothBumpMap,
    clothAlphaMap,
    dispose: () => {
      clothColorMap.dispose();
      clothBumpMap.dispose();
      clothAlphaMap.dispose();
    },
  };
}

/**
 * Generates an HDR studio reflection environment texture via PMREMGenerator.fromScene
 * using HDR emissive softbox panels (cold cyan rim strip, cool silver key softbox,
 * warm crimson underglow bounce, and dark studio walls) so high-metalness obsidian
 * steel (metalness 0.9) gleams across both hardware GPUs and software WebGL2.
 */
export function createProceduralStudioHdriEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const studioScene = new THREE.Scene();
  studioScene.background = new THREE.Color(0x05060b);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const sphereGeo = new THREE.SphereGeometry(1, 16, 12);

  // 1. Studio Key Softbox (Upper Front-Left Cool Silver)
  const keyMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(4.5, 5.2, 6.4),
  });
  const keyPanel = new THREE.Mesh(boxGeo, keyMat);
  keyPanel.position.set(-6, 7.5, 6);
  keyPanel.scale.set(7, 4, 0.4);
  keyPanel.lookAt(0, 0, 0);
  studioScene.add(keyPanel);

  // 2. Dramatic Cold Cyan Rim Strip (Back-Right)
  const cyanMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(0.9, 5.8, 7.6),
  });
  const cyanRimPanel = new THREE.Mesh(boxGeo, cyanMat);
  cyanRimPanel.position.set(7.5, 3.2, -6.2);
  cyanRimPanel.scale.set(5.5, 9, 0.4);
  cyanRimPanel.lookAt(0, 0, 0);
  studioScene.add(cyanRimPanel);

  // 3. Warm Crimson Sword Underglow Bounce (Lower Front-Right)
  const crimsonMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(5.4, 0.55, 0.95),
  });
  const crimsonBounce = new THREE.Mesh(sphereGeo, crimsonMat);
  crimsonBounce.position.set(3.2, -5.5, 4.8);
  crimsonBounce.scale.set(4.5, 2.2, 4.5);
  studioScene.add(crimsonBounce);

  // 4. Overhead Specular Rim Bar (Crisp Pauldron & Helm Bevel Highlights)
  const topBarMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(2.6, 3.2, 4.1),
  });
  const topBar = new THREE.Mesh(boxGeo, topBarMat);
  topBar.position.set(0, 9.5, -1);
  topBar.scale.set(11, 0.5, 3.5);
  studioScene.add(topBar);

  // 5. Subtle Left-Back Violet Fill Strip so silhouette never crushes into void
  const fillMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(1.1, 0.85, 2.2),
  });
  const fillPanel = new THREE.Mesh(boxGeo, fillMat);
  fillPanel.position.set(-7.5, 1.5, -5.5);
  fillPanel.scale.set(5, 7, 0.4);
  fillPanel.lookAt(0, 0, 0);
  studioScene.add(fillPanel);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromScene(studioScene, 0.04);

  boxGeo.dispose();
  sphereGeo.dispose();
  keyMat.dispose();
  cyanMat.dispose();
  crimsonMat.dispose();
  topBarMat.dispose();
  fillMat.dispose();
  pmrem.dispose();

  return envTarget.texture;
}
