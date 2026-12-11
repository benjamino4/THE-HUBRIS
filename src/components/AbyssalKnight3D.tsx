import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  createCapeClothTextureSet,
  createGreatswordTextureSet,
  createObsidianSteelTextureSet,
  createProceduralStudioHdriEnv,
  detectSoftwareWebGL,
  KNIGHT_PBR_SPECS,
  STUDIO_LIGHT_RIG,
  updateCapeClothVertices,
} from '../utils/knightMaterials';

const FLOOR_Y = -1.72;

/**
 * Generates an extruded beveled gothic armor plate centered on XY with z depth.
 */
function createBeveledShieldPlateGeometry(
  points: Array<[number, number]>,
  depth: number,
  bevelThickness = 0.025,
  bevelSize = 0.02
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Pre-curves a subdivided cloth mesh around the upper shoulder arch so it is
 * genuinely 3D-sculpted at rest rather than a flat plane.
 */
function createCurvedCapeGeometry(): {
  geometry: THREE.PlaneGeometry;
  restPositions: Float32Array;
} {
  const geometry = new THREE.PlaneGeometry(1.96, 2.5, 20, 28);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const uv = geometry.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i); // 0..1 across cape width
    const v = uv.getY(i); // 0 bottom hem .. 1 shoulder clasp
    const xCentered = u - 0.5;
    const dropRatio = 1 - v; // 0 at collar .. 1 at hem

    // Flare dramatically wider below the pauldrons so tattered cape frames both flanks
    const widthScale = 0.44 + dropRatio * 0.72;
    const curvedX = xCentered * 1.96 * widthScale;
    const shoulderArchZ = -Math.pow(xCentered * 2, 2) * (0.3 - dropRatio * 0.14);
    const drapeSlopeZ = -dropRatio * 0.42;
    const pleatZ = Math.cos(xCentered * Math.PI * 5) * 0.058 * dropRatio;

    pos.setXYZ(
      i,
      curvedX,
      (v - 0.5) * 2.5,
      shoulderArchZ + drapeSlopeZ + pleatZ
    );
  }

  geometry.computeVertexNormals();
  const restPositions = new Float32Array(pos.array as Float32Array);
  return { geometry, restPositions };
}

interface StudioEnvironmentAndBloomProps {
  isSoftwareGl: boolean;
}

/**
 * Configures the procedural HDRI Studio Reflection Environment and runs an
 * alpha-preserving Three.js EffectComposer + UnrealBloomPass on GPU devices
 * (or renders directly with identical studio lights & HDRI on software WebGL).
 */
const StudioEnvironmentAndBloom: React.FC<StudioEnvironmentAndBloomProps> = ({
  isSoftwareGl,
}) => {
  const { gl, scene, camera, size, invalidate } = useThree();
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);

  // 1. Procedural HDRI Studio Environment Reflection Map
  useEffect(() => {
    const envTexture = createProceduralStudioHdriEnv(gl);
    scene.environment = envTexture;
    scene.environmentIntensity = 1.45;
    invalidate();
    return () => {
      if (scene.environment === envTexture) {
        scene.environment = null;
      }
      envTexture.dispose();
    };
  }, [gl, scene, invalidate]);

  // 2. EffectComposer + RenderPass + UnrealBloomPass + OutputPass
  useEffect(() => {
    if (isSoftwareGl) return;

    gl.setClearColor(0x000000, 0);
    const renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, size.width),
      Math.max(1, size.height),
      {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
      }
    );

    const composer = new EffectComposer(gl, renderTarget);
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    composer.setSize(size.width, size.height);

    const renderPass = new RenderPass(scene, camera);
    renderPass.clearAlpha = 0;

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.88, // Volumetric bloom strength for glowing runes & eyes
      0.58, // Soft volumetric radius
      0.72  // HDR threshold so only emissives & hot speculars bloom
    );

    // Preserve transparent background alpha while letting bright emissive bloom glow softly into air
    bloomPass.blendMaterial.fragmentShader = /* glsl */ `
      uniform float opacity;
      uniform sampler2D tDiffuse;
      varying vec2 vUv;
      void main() {
        vec4 texel = texture2D( tDiffuse, vUv );
        float glowAlpha = clamp( max( texel.r, max( texel.g, texel.b ) ) * 1.4, 0.0, 1.0 );
        gl_FragColor = vec4( texel.rgb * opacity, glowAlpha * opacity );
      }
    `;
    bloomPass.blendMaterial.needsUpdate = true;

    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    composerRef.current = composer;
    bloomPassRef.current = bloomPass;

    return () => {
      composerRef.current = null;
      bloomPassRef.current = null;
      bloomPass.dispose();
      outputPass.dispose();
      renderTarget.dispose();
      composer.dispose();
    };
  }, [gl, scene, camera, isSoftwareGl]);

  // Keep composer matched to canvas size
  useEffect(() => {
    const composer = composerRef.current;
    const bloom = bloomPassRef.current;
    if (!composer || !bloom) return;
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    composer.setSize(size.width, size.height);
    bloom.setSize(size.width, size.height);
  }, [size.width, size.height]);

  // Software-WebGL paced invalidate loop (never freezes SwiftShader while animating cape/runes)
  useEffect(() => {
    if (!isSoftwareGl) return;
    invalidate();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        invalidate();
      }
    }, 95);
    return () => window.clearInterval(timer);
  }, [isSoftwareGl, invalidate]);

  // Render via EffectComposer on GPU, or direct gl.render on software WebGL
  useFrame(() => {
    gl.setClearColor(0x000000, 0);
    if (!isSoftwareGl && composerRef.current) {
      composerRef.current.render();
    } else {
      gl.render(scene, camera);
    }
  }, 1);

  return null;
};

interface AbyssalKnightRigProps {
  dragYawRef: React.MutableRefObject<number>;
  pointerTiltRef: React.MutableRefObject<{ x: number; y: number }>;
  isSoftwareGl: boolean;
}

const AbyssalKnightRig: React.FC<AbyssalKnightRigProps> = ({
  dragYawRef,
  pointerTiltRef,
  isSoftwareGl,
}) => {
  const { gl } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const chestGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const leftPauldronRef = useRef<THREE.Group>(null);
  const rightPauldronRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const swordRuneMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const eyesMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coreCrystalMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const swordGlowLightRef = useRef<THREE.PointLight>(null);

  const maxAniso = useMemo(
    () => (isSoftwareGl ? 1 : Math.min(8, gl.capabilities.getMaxAnisotropy())),
    [gl, isSoftwareGl]
  );

  // 1. Procedural PBR Textures
  const obsidianTex = useMemo(
    () => createObsidianSteelTextureSet(maxAniso),
    [maxAniso]
  );
  const swordTex = useMemo(
    () => createGreatswordTextureSet(maxAniso),
    [maxAniso]
  );
  const capeTex = useMemo(
    () => createCapeClothTextureSet(maxAniso),
    [maxAniso]
  );

  useEffect(() => {
    return () => {
      obsidianTex.dispose();
      swordTex.dispose();
      capeTex.dispose();
    };
  }, [obsidianTex, swordTex, capeTex]);

  // 2. Shared Expensive PBR Materials (MeshPhysicalMaterial + MeshStandardMaterial)
  const materials = useMemo(() => {
    const obsidianArmor = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(KNIGHT_PBR_SPECS.obsidianArmor.colorHex),
      map: obsidianTex.albedoMap,
      bumpMap: obsidianTex.bumpMap,
      bumpScale: KNIGHT_PBR_SPECS.obsidianArmor.bumpScale,
      roughnessMap: obsidianTex.roughnessMap,
      roughness: KNIGHT_PBR_SPECS.obsidianArmor.roughness,
      metalness: KNIGHT_PBR_SPECS.obsidianArmor.metalness,
      clearcoat: KNIGHT_PBR_SPECS.obsidianArmor.clearcoat,
      clearcoatRoughness: KNIGHT_PBR_SPECS.obsidianArmor.clearcoatRoughness,
      envMapIntensity: KNIGHT_PBR_SPECS.obsidianArmor.envMapIntensity,
      emissive: new THREE.Color(KNIGHT_PBR_SPECS.crimsonFissures.emissiveHex),
      emissiveMap: obsidianTex.emissiveCracksMap,
      emissiveIntensity: KNIGHT_PBR_SPECS.crimsonFissures.emissiveIntensity,
      toneMapped: false,
    });

    // Dark articulated mail / under-armor joints (distinct lower metalness & higher roughness >= 0.25 diff)
    const underMail = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#13141d'),
      bumpMap: obsidianTex.bumpMap,
      bumpScale: 0.02,
      roughness: 0.62,
      metalness: 0.55,
      envMapIntensity: 0.9,
    });

    // Gunmetal cyan-tinted trim & beveled ridges
    const forgedEdgeTrim = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#475569'),
      roughness: 0.22,
      metalness: 0.94,
      envMapIntensity: 1.75,
    });

    // Horn ivory-obsidian bone keratin
    const hornObsidian = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#17141f'),
      bumpMap: obsidianTex.bumpMap,
      bumpScale: 0.045,
      roughness: 0.34,
      metalness: 0.42,
      clearcoat: 0.6,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.35,
    });

    // Glowing Crimson Eyes & Abyssal Core Crystal (volumetric UnrealBloomPass emitters)
    const crimsonEmissive = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff1e3a'),
      emissive: new THREE.Color('#ff1a35'),
      emissiveIntensity: 3.1,
      roughness: 0.15,
      metalness: 0.2,
      toneMapped: false,
    });

    // Cold Cyan Arcane Trim Accents
    const cyanRuneAccent = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#22d3ee'),
      emissive: new THREE.Color('#06b6d4'),
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.4,
      toneMapped: false,
    });

    // Rune-Etched Greatsword Blade
    const swordBlade = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      map: swordTex.bladeMap,
      bumpMap: swordTex.bladeBumpMap,
      bumpScale: 0.03,
      roughnessMap: swordTex.bladeRoughnessMap,
      roughness: KNIGHT_PBR_SPECS.greatswordBlade.roughness,
      metalness: KNIGHT_PBR_SPECS.greatswordBlade.metalness,
      clearcoat: KNIGHT_PBR_SPECS.greatswordBlade.clearcoat,
      anisotropy: KNIGHT_PBR_SPECS.greatswordBlade.anisotropy,
      envMapIntensity: 1.8,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: swordTex.runeEmissiveMap,
      emissiveIntensity: KNIGHT_PBR_SPECS.greatswordBlade.runeEmissiveIntensity,
      toneMapped: false,
    });

    // Tattered Flowing Cloth Cape
    const capeCloth = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      map: capeTex.clothColorMap,
      bumpMap: capeTex.clothBumpMap,
      bumpScale: 0.032,
      alphaMap: capeTex.clothAlphaMap,
      alphaTest: KNIGHT_PBR_SPECS.tatteredCape.alphaTest,
      roughness: KNIGHT_PBR_SPECS.tatteredCape.roughness,
      metalness: KNIGHT_PBR_SPECS.tatteredCape.metalness,
      sheen: KNIGHT_PBR_SPECS.tatteredCape.sheen,
      sheenColor: new THREE.Color(KNIGHT_PBR_SPECS.tatteredCape.sheenColorHex),
      sheenRoughness: KNIGHT_PBR_SPECS.tatteredCape.sheenRoughness,
      side: THREE.DoubleSide,
    });

    // Fractured Basalt Ruin Pedestal
    const basaltStone = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#181a24'),
      bumpMap: obsidianTex.bumpMap,
      bumpScale: 0.055,
      roughness: 0.88,
      metalness: 0.14,
      envMapIntensity: 0.75,
    });

    return {
      obsidianArmor,
      underMail,
      forgedEdgeTrim,
      hornObsidian,
      crimsonEmissive,
      cyanRuneAccent,
      swordBlade,
      capeCloth,
      basaltStone,
    };
  }, [obsidianTex, swordTex, capeTex]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // 3. Multi-Part Sculpted 3D Geometries (ExtrudeGeometry, LatheGeometry, TubeGeometry)
  const geometries = useMemo(() => {
    // Sculpted Gothic Cuirass (Broad V-Tapered Chestplate)
    const chestPlate = createBeveledShieldPlateGeometry(
      [
        [0, -0.45],
        [0.32, -0.24],
        [0.48, 0.24],
        [0.32, 0.43],
        [0.14, 0.35],
        [0, 0.4],
        [-0.14, 0.35],
        [-0.32, 0.43],
        [-0.48, 0.24],
        [-0.32, -0.24],
      ],
      0.3,
      0.048,
      0.034
    );

    // Layered Abdominal Lame Band
    const abLame = createBeveledShieldPlateGeometry(
      [
        [0, -0.14],
        [0.31, -0.05],
        [0.27, 0.13],
        [0, 0.09],
        [-0.27, 0.13],
        [-0.31, -0.05],
      ],
      0.24,
      0.03,
      0.02
    );

    // Waist Tasset Armor Plate
    const tassetPlate = createBeveledShieldPlateGeometry(
      [
        [0, -0.26],
        [0.16, -0.16],
        [0.18, 0.2],
        [-0.14, 0.22],
        [-0.15, -0.12],
      ],
      0.045,
      0.018,
      0.015
    );

    // Gorget Collar
    const gorgetProfile = [
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.27, 0.04),
      new THREE.Vector2(0.24, 0.14),
      new THREE.Vector2(0.19, 0.2),
    ];
    const gorget = new THREE.LatheGeometry(gorgetProfile, 24);
    gorget.computeVertexNormals();

    // Sculpted Armet Helm Cranium Dome
    const helmProfile = [
      new THREE.Vector2(0.01, 0.34),
      new THREE.Vector2(0.12, 0.29),
      new THREE.Vector2(0.2, 0.17),
      new THREE.Vector2(0.21, -0.02),
      new THREE.Vector2(0.17, -0.18),
      new THREE.Vector2(0.13, -0.23),
    ];
    const helmDome = new THREE.LatheGeometry(helmProfile, 24);
    helmDome.computeVertexNormals();

    // Sharp V-Pointed Armet Beak Visor (Angled gothic prow rather than blocky box)
    const helmVisor = createBeveledShieldPlateGeometry(
      [
        [0, -0.23],
        [0.15, -0.11],
        [0.18, 0.08],
        [0, 0.15],
        [-0.18, 0.08],
        [-0.15, -0.11],
      ],
      0.17,
      0.038,
      0.022
    );

    // Sagittal Crown Crest Ridge
    const helmCrest = createBeveledShieldPlateGeometry(
      [
        [0, 0],
        [0.08, 0.22],
        [0.04, 0.42],
        [-0.14, 0.34],
        [-0.18, 0.04],
      ],
      0.036,
      0.014,
      0.01
    );
    helmCrest.rotateY(Math.PI / 2);

    // Twin Swept Curved Obsidian Horns (TubeGeometry along 3D CatmullRomCurve3)
    const createHornGeo = (side: -1 | 1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.14, 0.12, 0.02),
        new THREE.Vector3(side * 0.32, 0.26, -0.06),
        new THREE.Vector3(side * 0.42, 0.52, -0.14),
        new THREE.Vector3(side * 0.34, 0.78, -0.04),
        new THREE.Vector3(side * 0.24, 0.92, 0.12),
      ]);
      const tube = new THREE.TubeGeometry(curve, 24, 0.062, 12, false);
      // Taper radius along horn spine cleanly toward tip
      const pos = tube.attributes.position as THREE.BufferAttribute;
      const center = new THREE.Vector3();
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        const ringIdx = Math.floor(i / 13);
        const t = Math.min(1, ringIdx / 24);
        curve.getPointAt(t, center);
        v.fromBufferAttribute(pos, i).sub(center);
        const taper = Math.max(0.08, 1 - Math.pow(t, 1.35) * 0.92);
        v.multiplyScalar(taper).add(center);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      tube.computeVertexNormals();
      return tube;
    };
    const leftHorn = createHornGeo(-1);
    const rightHorn = createHornGeo(1);

    // Articulated Pauldron Curved Lames (3 tiered partial shells)
    const pauldronUpper = new THREE.SphereGeometry(0.28, 22, 16, 0, Math.PI * 1.15, 0, Math.PI * 0.58);
    const pauldronMid = new THREE.CylinderGeometry(0.25, 0.29, 0.14, 20, 1, false, 0, Math.PI * 1.1);
    const pauldronFin = createBeveledShieldPlateGeometry(
      [
        [0, 0],
        [0.16, 0.08],
        [0.09, 0.36],
        [-0.08, 0.14],
      ],
      0.045,
      0.015,
      0.012
    );

    // Contoured Limb Armor (Bicep, Forearm Vambrace, Thigh Cuisse, Shin Greave)
    const limbArmSegment = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.085, 0),
        new THREE.Vector2(0.115, 0.14),
        new THREE.Vector2(0.105, 0.34),
        new THREE.Vector2(0.082, 0.44),
      ],
      18
    );
    limbArmSegment.computeVertexNormals();

    const thighCuisse = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.12, 0),
        new THREE.Vector2(0.155, 0.24),
        new THREE.Vector2(0.168, 0.46),
        new THREE.Vector2(0.13, 0.56),
      ],
      20
    );
    thighCuisse.computeVertexNormals();

    const shinGreave = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.088, 0),
        new THREE.Vector2(0.125, 0.28),
        new THREE.Vector2(0.132, 0.48),
        new THREE.Vector2(0.105, 0.62),
      ],
      20
    );
    shinGreave.computeVertexNormals();

    // Knee / Elbow Winged Guard
    const kneeGuard = createBeveledShieldPlateGeometry(
      [
        [0, -0.14],
        [0.13, -0.02],
        [0.09, 0.14],
        [0, 0.18],
        [-0.09, 0.14],
        [-0.13, -0.02],
      ],
      0.08,
      0.022,
      0.016
    );

    // Gothic Sabaton Armored Boot
    const sabatonFoot = createBeveledShieldPlateGeometry(
      [
        [-0.1, -0.06],
        [0.1, -0.06],
        [0.12, 0.12],
        [0.06, 0.34],
        [0, 0.42],
        [-0.06, 0.34],
        [-0.12, 0.12],
      ],
      0.11,
      0.024,
      0.018
    );
    sabatonFoot.rotateX(Math.PI / 2);

    // Massive Rune-Etched Greatsword Blade (ExtrudeGeometry with fuller spine + tapered tip)
    const swordBlade = createBeveledShieldPlateGeometry(
      [
        [-0.135, 0],
        [0.135, 0],
        [0.12, 1.42],
        [0.075, 1.72],
        [0, 1.96],
        [-0.075, 1.72],
        [-0.12, 1.42],
      ],
      0.036,
      0.022,
      0.025
    );
    // Normalize blade UVs to 0..1 for vertical rune strip placement
    const bPos = swordBlade.attributes.position as THREE.BufferAttribute;
    const bUv = swordBlade.attributes.uv as THREE.BufferAttribute;
    swordBlade.computeBoundingBox();
    const minY = swordBlade.boundingBox!.min.y;
    const maxY = swordBlade.boundingBox!.max.y;
    const minX = swordBlade.boundingBox!.min.x;
    const maxX = swordBlade.boundingBox!.max.x;
    for (let i = 0; i < bPos.count; i++) {
      const u = (bPos.getX(i) - minX) / Math.max(0.001, maxX - minX);
      const v = (bPos.getY(i) - minY) / Math.max(0.001, maxY - minY);
      bUv.setXY(i, u, v);
    }
    bUv.needsUpdate = true;

    // Swept Gothic Crossguard
    const swordCrossguard = createBeveledShieldPlateGeometry(
      [
        [0, -0.08],
        [0.24, -0.03],
        [0.44, 0.12],
        [0.34, 0.04],
        [0.14, 0.07],
        [0, 0.12],
        [-0.14, 0.07],
        [-0.34, 0.04],
        [-0.44, 0.12],
        [-0.24, -0.03],
      ],
      0.08,
      0.02,
      0.015
    );

    const swordHilt = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.04, 0),
        new THREE.Vector2(0.034, 0.18),
        new THREE.Vector2(0.042, 0.34),
        new THREE.Vector2(0.052, 0.44),
      ],
      16
    );
    swordHilt.computeVertexNormals();

    // Sculpted Fractured Basalt Dais Pedestal
    const dais = new THREE.LatheGeometry(
      [
        new THREE.Vector2(1.22, -0.32),
        new THREE.Vector2(1.12, -0.14),
        new THREE.Vector2(0.95, -0.04),
        new THREE.Vector2(0.86, 0.0),
        new THREE.Vector2(0, 0.0),
      ],
      10
    );
    dais.computeVertexNormals();

    const { geometry: capeGeo, restPositions: capeRest } = createCurvedCapeGeometry();

    return {
      chestPlate,
      abLame,
      tassetPlate,
      gorget,
      helmDome,
      helmVisor,
      helmCrest,
      leftHorn,
      rightHorn,
      pauldronUpper,
      pauldronMid,
      pauldronFin,
      limbArmSegment,
      thighCuisse,
      shinGreave,
      kneeGuard,
      sabatonFoot,
      swordBlade,
      swordCrossguard,
      swordHilt,
      dais,
      capeGeo,
      capeRest,
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.chestPlate.dispose();
      geometries.abLame.dispose();
      geometries.tassetPlate.dispose();
      geometries.gorget.dispose();
      geometries.helmDome.dispose();
      geometries.helmVisor.dispose();
      geometries.helmCrest.dispose();
      geometries.leftHorn.dispose();
      geometries.rightHorn.dispose();
      geometries.pauldronUpper.dispose();
      geometries.pauldronMid.dispose();
      geometries.pauldronFin.dispose();
      geometries.limbArmSegment.dispose();
      geometries.thighCuisse.dispose();
      geometries.shinGreave.dispose();
      geometries.kneeGuard.dispose();
      geometries.sabatonFoot.dispose();
      geometries.swordBlade.dispose();
      geometries.swordCrossguard.dispose();
      geometries.swordHilt.dispose();
      geometries.dais.dispose();
      geometries.capeGeo.dispose();
    };
  }, [geometries]);

  // 4. Per-Frame Articulation, Breathing, Cape Cloth Physics & Volumetric Bloom Pulse
  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    // Smooth interactive drag yaw + subtle pointer tracking
    if (rootGroupRef.current) {
      const targetRotY = -0.22 + dragYawRef.current + pointerTiltRef.current.x * 0.24;
      rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.y,
        targetRotY,
        7,
        dt
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.x,
        pointerTiltRef.current.y * 0.08,
        7,
        dt
      );
    }

    // Heroic breathing weight shift on torso & pauldrons
    const breath = Math.sin(t * 1.75);
    if (chestGroupRef.current) {
      chestGroupRef.current.position.y = 0.42 + breath * 0.018;
      chestGroupRef.current.rotation.x = 0.03 + breath * 0.014;
    }
    if (leftPauldronRef.current) {
      leftPauldronRef.current.rotation.z = 0.28 + breath * 0.028;
    }
    if (rightPauldronRef.current) {
      rightPauldronRef.current.rotation.z = -0.28 - breath * 0.028;
    }
    if (headGroupRef.current) {
      headGroupRef.current.rotation.y = 0.14 + Math.sin(t * 0.85) * 0.045;
      headGroupRef.current.rotation.x = 0.05 + breath * 0.016;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.34 + breath * 0.016;
    }

    // Real-time Sine-Wave Vertex Cloth Physics on Tattered Cape
    updateCapeClothVertices(geometries.capeGeo, geometries.capeRest, t);

    // Living crimson pulse on glowing fissures, sword runes, eyes, and under-glow light
    const pulse = 0.88 + Math.sin(t * 2.4) * 0.18;
    if (swordRuneMatRef.current) {
      swordRuneMatRef.current.emissiveIntensity =
        KNIGHT_PBR_SPECS.greatswordBlade.runeEmissiveIntensity * pulse;
    }
    if (eyesMatRef.current) {
      eyesMatRef.current.emissiveIntensity = 3.1 + Math.sin(t * 3.2) * 0.45;
    }
    if (coreCrystalMatRef.current) {
      coreCrystalMatRef.current.emissiveIntensity = 2.8 * pulse;
    }
    if (swordGlowLightRef.current) {
      swordGlowLightRef.current.intensity =
        STUDIO_LIGHT_RIG.warmCrimsonUnderglow.intensity * (0.9 + Math.sin(t * 2.4) * 0.2);
    }
  });

  return (
    <group ref={rootGroupRef} position={[0, -0.05, 0]} rotation={[0, -0.22, 0]}>
      {/* ================================================================= */}
      {/* SCULPTED FRACTURED OBSIDIAN DAIS PEDESTAL (GROUNDED AT FLOOR_Y)   */}
      {/* ================================================================= */}
      <group position={[0, FLOOR_Y, 0]}>
        <mesh geometry={geometries.dais} material={materials.basaltStone} receiveShadow />
        {/* Recessed Glowing 3D Arcane Dais Channel */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.cyanRuneAccent}>
          <torusGeometry args={[0.78, 0.014, 12, 48]} />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.crimsonEmissive}>
          <torusGeometry args={[0.56, 0.01, 10, 40]} />
        </mesh>
        {/* Jagged Obsidian Stone Shards Framing Pedestal */}
        {[
          { pos: [-0.88, -0.04, 0.28], rot: [0.2, 0.4, -0.35], scale: [0.16, 0.34, 0.14] },
          { pos: [0.92, -0.06, -0.18], rot: [-0.15, 0.9, 0.4], scale: [0.18, 0.42, 0.16] },
          { pos: [-0.62, -0.08, -0.68], rot: [-0.3, -0.5, -0.2], scale: [0.15, 0.28, 0.15] },
          { pos: [0.58, -0.06, 0.68], rot: [0.28, 0.2, 0.25], scale: [0.14, 0.26, 0.14] },
        ].map((shard, idx) => (
          <mesh
            key={`shard-${idx}`}
            position={shard.pos as [number, number, number]}
            rotation={shard.rot as [number, number, number]}
            scale={shard.scale as [number, number, number]}
            material={materials.basaltStone}
          >
            <octahedronGeometry args={[1, 0]} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* LOWER BODY RIG: SABATONS, GREAVES, KNEE COPS, CUISSES, TASSETS    */}
      {/* ================================================================= */}
      {/* Left Leg (Forward combat stance) */}
      <group position={[-0.25, -1.66, 0.08]} rotation={[0.04, 0.18, -0.05]}>
        <mesh geometry={geometries.sabatonFoot} position={[0, 0.06, 0.08]} material={materials.obsidianArmor} castShadow />
        <mesh geometry={geometries.shinGreave} position={[0, 0.12, 0]} material={materials.obsidianArmor} castShadow />
        <mesh geometry={geometries.kneeGuard} position={[0, 0.72, 0.11]} material={materials.forgedEdgeTrim} castShadow />
        <mesh geometry={geometries.thighCuisse} position={[0, 0.76, -0.02]} material={materials.underMail} castShadow />
        <mesh geometry={geometries.tassetPlate} position={[-0.14, 1.24, 0.14]} rotation={[0.16, -0.35, -0.22]} material={materials.obsidianArmor} />
      </group>

      {/* Right Leg (Planted anchor leg) */}
      <group position={[0.25, -1.66, -0.05]} rotation={[-0.04, -0.18, 0.05]}>
        <mesh geometry={geometries.sabatonFoot} position={[0, 0.06, 0.08]} material={materials.obsidianArmor} castShadow />
        <mesh geometry={geometries.shinGreave} position={[0, 0.12, 0]} material={materials.obsidianArmor} castShadow />
        <mesh geometry={geometries.kneeGuard} position={[0, 0.72, 0.11]} material={materials.forgedEdgeTrim} castShadow />
        <mesh geometry={geometries.thighCuisse} position={[0, 0.76, -0.02]} material={materials.underMail} castShadow />
        <mesh geometry={geometries.tassetPlate} position={[0.14, 1.24, 0.14]} rotation={[0.16, 0.35, 0.22]} material={materials.obsidianArmor} />
      </group>

      {/* Pelvis Fauld & Heavy Gothic Belt Girdle */}
      <group position={[0, -0.22, 0.02]}>
        <mesh geometry={geometries.abLame} position={[0, -0.06, 0.02]} scale={[1.08, 1.35, 1.1]} material={materials.underMail} />
        <mesh geometry={geometries.tassetPlate} position={[0, -0.18, 0.15]} scale={[0.92, 0.95, 1.1]} material={materials.obsidianArmor} />
        <mesh position={[0, 0.08, 0.17]} rotation={[0, 0, Math.PI / 4]} material={materials.forgedEdgeTrim}>
          <boxGeometry args={[0.14, 0.14, 0.06]} />
        </mesh>
        <mesh position={[0, 0.08, 0.2]} material={materials.crimsonEmissive}>
          <octahedronGeometry args={[0.042, 0]} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* ARTICULATED TORSO, BREASTPLATE, CORE, PAULDRONS, HELM, CAPE       */}
      {/* ================================================================= */}
      <group ref={chestGroupRef} position={[0, 0.42, 0]}>
        {/* Tiered Abdominal Lames */}
        <mesh geometry={geometries.abLame} position={[0, -0.44, 0.02]} scale={[0.92, 1.0, 0.96]} material={materials.underMail} />
        <mesh geometry={geometries.abLame} position={[0, -0.28, 0.03]} scale={[0.98, 1.0, 1.0]} material={materials.obsidianArmor} />

        {/* Layered Beveled Obsidian Breastplate (Cuirass) */}
        <mesh geometry={geometries.chestPlate} position={[0, 0.08, 0.02]} material={materials.obsidianArmor} castShadow />

        {/* Raised Steel Trim Keel + Crimson Abyssal Heart Core */}
        <mesh position={[0, 0.11, 0.185]} material={materials.forgedEdgeTrim}>
          <octahedronGeometry args={[0.095, 0]} />
        </mesh>
        <mesh position={[0, 0.11, 0.215]} scale={[0.7, 1.15, 0.65]}>
          <octahedronGeometry args={[0.068, 0]} />
          <primitive object={materials.crimsonEmissive} ref={coreCrystalMatRef} attach="material" />
        </mesh>

        {/* Armored Gorget Neck Guard */}
        <mesh geometry={geometries.gorget} position={[0, 0.36, 0]} material={materials.forgedEdgeTrim} />

        {/* --------------------------------------------------------------- */}
        {/* TATTERED FLOWING CAPE (VERTEX SINE-WAVE CLOTH PHYSICS)          */}
        {/* --------------------------------------------------------------- */}
        <group position={[0, -0.6, -0.24]} rotation={[0.04, 0.1, 0]}>
          <mesh
            geometry={geometries.capeGeo}
            material={materials.capeCloth}
            castShadow
            receiveShadow
          />
          {/* Dual Sculpted Shoulder Clasp Medallions */}
          <mesh position={[-0.27, 1.12, 0.12]} material={materials.forgedEdgeTrim}>
            <octahedronGeometry args={[0.064, 0]} />
          </mesh>
          <mesh position={[0.27, 1.12, 0.12]} material={materials.forgedEdgeTrim}>
            <octahedronGeometry args={[0.064, 0]} />
          </mesh>
        </group>

        {/* --------------------------------------------------------------- */}
        {/* ARTICULATED LEFT PAULDRON & GUARD STANCE ARM                    */}
        {/* --------------------------------------------------------------- */}
        <group position={[-0.46, 0.28, 0]}>
          {/* Armored Shoulder Socket Joint */}
          <mesh position={[0.02, -0.06, 0]} material={materials.underMail}>
            <sphereGeometry args={[0.135, 16, 12]} />
          </mesh>
          <group ref={leftPauldronRef} rotation={[0, 0, 0.28]}>
            <mesh geometry={geometries.pauldronUpper} rotation={[0, -Math.PI * 0.55, 0]} material={materials.obsidianArmor} castShadow />
            <mesh geometry={geometries.pauldronMid} position={[-0.03, -0.1, 0]} rotation={[0, -Math.PI * 0.5, 0.18]} material={materials.forgedEdgeTrim} />
            <mesh geometry={geometries.pauldronFin} position={[-0.12, 0.22, 0.02]} rotation={[0, 0, 0.45]} material={materials.forgedEdgeTrim} />
            <mesh position={[-0.14, 0.08, 0.12]} rotation={[0.2, 0.3, -0.4]} material={materials.cyanRuneAccent}>
              <boxGeometry args={[0.16, 0.018, 0.02]} />
            </mesh>
          </group>

          {/* Left Upper Arm, Couter Spike, Fluted Vambrace & Gauntlet */}
          <group position={[-0.04, -0.06, 0.02]} rotation={[0.24, 0.16, 0.3]}>
            <mesh geometry={geometries.limbArmSegment} position={[0, -0.42, 0]} material={materials.underMail} />
            <mesh geometry={geometries.kneeGuard} position={[-0.05, -0.44, -0.05]} rotation={[0, -0.8, 0]} material={materials.forgedEdgeTrim} />
            <group position={[0, -0.44, 0]} rotation={[-0.78, 0.25, -0.25]}>
              <mesh geometry={geometries.limbArmSegment} position={[0, -0.4, 0]} scale={[0.92, 0.96, 0.92]} material={materials.obsidianArmor} />
              {/* Left Arm Shield-Vane Crest */}
              <mesh geometry={geometries.pauldronFin} position={[-0.09, -0.22, 0.04]} rotation={[0, -Math.PI / 2, Math.PI]} material={materials.forgedEdgeTrim} />
              <mesh position={[0, -0.44, 0]} material={materials.obsidianArmor}>
                <dodecahedronGeometry args={[0.085, 0]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* --------------------------------------------------------------- */}
        {/* ARTICULATED RIGHT PAULDRON, SWORD ARM & RUNE GREATSWORD         */}
        {/* --------------------------------------------------------------- */}
        <group position={[0.46, 0.28, 0]}>
          {/* Armored Shoulder Socket Joint */}
          <mesh position={[-0.02, -0.06, 0]} material={materials.underMail}>
            <sphereGeometry args={[0.135, 16, 12]} />
          </mesh>
          <group ref={rightPauldronRef} rotation={[0, 0, -0.28]}>
            <mesh geometry={geometries.pauldronUpper} rotation={[0, Math.PI * 0.45, 0]} material={materials.obsidianArmor} castShadow />
            <mesh geometry={geometries.pauldronMid} position={[0.03, -0.1, 0]} rotation={[0, Math.PI * 0.45, -0.18]} material={materials.forgedEdgeTrim} />
            <mesh geometry={geometries.pauldronFin} position={[0.12, 0.22, 0.02]} rotation={[0, Math.PI, 0.45]} material={materials.forgedEdgeTrim} />
            <mesh position={[0.14, 0.08, 0.12]} rotation={[0.2, -0.3, 0.4]} material={materials.cyanRuneAccent}>
              <boxGeometry args={[0.16, 0.018, 0.02]} />
            </mesh>
          </group>

          {/* Right Arm Gripping the Massive Rune-Etched Greatsword */}
          <group ref={rightArmRef} position={[0.06, -0.06, 0.04]} rotation={[-0.32, -0.18, -0.24]}>
            <mesh geometry={geometries.limbArmSegment} position={[0, -0.42, 0]} material={materials.underMail} />
            <mesh geometry={geometries.kneeGuard} position={[0.05, -0.44, -0.05]} rotation={[0, 0.8, 0]} material={materials.forgedEdgeTrim} />
            <group position={[0, -0.44, 0]} rotation={[-0.56, -0.16, 0.12]}>
              <mesh geometry={geometries.limbArmSegment} position={[0, -0.4, 0]} scale={[0.92, 0.96, 0.92]} material={materials.obsidianArmor} />
              {/* Armored Gauntlet Gripping Greatsword Hilt */}
              <mesh position={[0, -0.45, 0.03]} material={materials.obsidianArmor}>
                <dodecahedronGeometry args={[0.09, 0]} />
              </mesh>

              {/* MASSIVE RUNE-ETCHED GREATSWORD */}
              <group position={[0.06, -0.44, 0.08]} rotation={[Math.PI + 0.54, 0.16, -0.28]}>
                {/* Faceted Crimson Pommel Jewel */}
                <mesh position={[0, -0.24, 0]} material={materials.crimsonEmissive}>
                  <octahedronGeometry args={[0.068, 0]} />
                </mesh>
                {/* Turned Ribbed Hilt */}
                <mesh geometry={geometries.swordHilt} position={[0, -0.2, 0]} material={materials.underMail} />
                {/* Swept Gothic Crossguard + Core Gem */}
                <mesh geometry={geometries.swordCrossguard} position={[0, 0.24, 0]} material={materials.forgedEdgeTrim} />
                <mesh position={[0, 0.25, 0.045]} material={materials.crimsonEmissive}>
                  <octahedronGeometry args={[0.048, 0]} />
                </mesh>
                {/* Twin-Edged Broad Blade with Glowing Carved Runes */}
                <mesh geometry={geometries.swordBlade} position={[0, 1.22, 0]} castShadow>
                  <primitive object={materials.swordBlade} ref={swordRuneMatRef} attach="material" />
                </mesh>
                {/* Warm Crimson Under-Glow PointLight Radiating from the Sword */}
                <pointLight
                  ref={swordGlowLightRef}
                  position={[0, 1.1, 0.34]}
                  color={STUDIO_LIGHT_RIG.warmCrimsonUnderglow.color}
                  intensity={STUDIO_LIGHT_RIG.warmCrimsonUnderglow.intensity}
                  distance={STUDIO_LIGHT_RIG.warmCrimsonUnderglow.distance}
                  decay={1.8}
                />
              </group>
            </group>
          </group>
        </group>

        {/* --------------------------------------------------------------- */}
        {/* HORNED GOTHIC HELM & VOLUMETRIC GLOWING CRIMSON EYES            */}
        {/* --------------------------------------------------------------- */}
        <group ref={headGroupRef} position={[0, 0.66, 0.02]}>
          <mesh geometry={geometries.helmDome} material={materials.obsidianArmor} castShadow />
          <mesh
            geometry={geometries.helmVisor}
            position={[0, -0.05, 0.11]}
            rotation={[0.12, 0, 0]}
            scale={[0.88, 1.04, 1.15]}
            material={materials.obsidianArmor}
            castShadow
          />
          {/* Sharp Steel Nose/Brow Ridge */}
          <mesh position={[0, -0.03, 0.232]} rotation={[0.14, 0, 0]} material={materials.forgedEdgeTrim}>
            <boxGeometry args={[0.026, 0.2, 0.04]} />
          </mesh>
          <mesh position={[0, 0.065, 0.215]} rotation={[0.25, 0, 0]} material={materials.forgedEdgeTrim}>
            <boxGeometry args={[0.26, 0.024, 0.06]} />
          </mesh>
          <mesh geometry={geometries.helmCrest} position={[0, 0.19, -0.02]} material={materials.forgedEdgeTrim} />

          {/* Swept Curved Obsidian Horns */}
          <mesh geometry={geometries.leftHorn} material={materials.hornObsidian} castShadow />
          <mesh geometry={geometries.rightHorn} material={materials.hornObsidian} castShadow />

          {/* Fierce Angled Volumetric Crimson Visor Eyes */}
          <mesh position={[-0.062, 0.022, 0.242]} rotation={[0.1, -0.34, -0.24]}>
            <boxGeometry args={[0.072, 0.018, 0.028]} />
            <primitive object={materials.crimsonEmissive} ref={eyesMatRef} attach="material" />
          </mesh>
          <mesh position={[0.062, 0.022, 0.242]} rotation={[0.1, 0.34, 0.24]}>
            <boxGeometry args={[0.072, 0.018, 0.028]} />
            <primitive object={materials.crimsonEmissive} attach="material" />
          </mesh>
        </group>
      </group>
    </group>
  );
};

interface AbyssalKnight3DCanvasProps {
  onInspect: () => void;
}

export const AbyssalKnight3DCanvas: React.FC<AbyssalKnight3DCanvasProps> = React.memo(
  ({ onInspect }) => {
    const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
    const dragYawRef = useRef(0);
    const pointerTiltRef = useRef({ x: 0, y: 0 });
    const dragStateRef = useRef({ active: false, startX: 0, baseYaw: 0, movedPx: 0 });

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      dragStateRef.current = {
        active: true,
        startX: e.clientX,
        baseYaw: dragYawRef.current,
        movedPx: 0,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerTiltRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }
      if (dragStateRef.current.active) {
        const dx = e.clientX - dragStateRef.current.startX;
        dragStateRef.current.movedPx = Math.max(dragStateRef.current.movedPx, Math.abs(dx));
        dragYawRef.current = dragStateRef.current.baseYaw + dx * 0.012;
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStateRef.current.active) {
        const wasTap = dragStateRef.current.movedPx < 8;
        dragStateRef.current.active = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        if (wasTap) {
          onInspect();
        }
      }
    };

    return (
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          pointerTiltRef.current = { x: 0, y: 0 };
        }}
        className="w-full h-full touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <Canvas
          frameloop={isSoftwareGl ? 'demand' : 'always'}
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ position: [0.06, 0.08, 6.1], fov: 38, near: 0.1, far: 40 }}
          gl={{
            alpha: true,
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.24,
          }}
          style={{ width: '100%', height: '100%', background: 'transparent' }}
        >
          {/* Studio Three-Point Rim Lighting Rig */}
          <hemisphereLight
            color={STUDIO_LIGHT_RIG.hemisphereFill.skyColor}
            groundColor={STUDIO_LIGHT_RIG.hemisphereFill.groundColor}
            intensity={STUDIO_LIGHT_RIG.hemisphereFill.intensity}
          />
          {/* Key Light */}
          <directionalLight
            color={STUDIO_LIGHT_RIG.keyLight.color}
            intensity={STUDIO_LIGHT_RIG.keyLight.intensity}
            position={STUDIO_LIGHT_RIG.keyLight.position}
            castShadow={!isSoftwareGl}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          {/* Dramatic Cold Cyan Directional Rim-Light */}
          <directionalLight
            color={STUDIO_LIGHT_RIG.coldCyanRim.color}
            intensity={STUDIO_LIGHT_RIG.coldCyanRim.intensity}
            position={STUDIO_LIGHT_RIG.coldCyanRim.position}
          />
          {/* Subtle Left-Back Steel Edge Rim */}
          <directionalLight
            color="#93c5fd"
            intensity={1.65}
            position={[-3.4, 2.1, -2.5]}
          />
          {/* Subtle Warm Crimson Back/Under-Fill */}
          <pointLight
            color="#ff2442"
            intensity={2.8}
            distance={7}
            position={[-1.4, -1.35, 1.8]}
          />

          <StudioEnvironmentAndBloom isSoftwareGl={isSoftwareGl} />
          <AbyssalKnightRig
            dragYawRef={dragYawRef}
            pointerTiltRef={pointerTiltRef}
            isSoftwareGl={isSoftwareGl}
          />
        </Canvas>
      </div>
    );
  }
);
