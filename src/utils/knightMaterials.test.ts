import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeCapeClothVertexOffset,
  isSoftwareWebGLRenderer,
  KNIGHT_PBR_SPECS,
  STUDIO_LIGHT_RIG,
  updateCapeClothVertices,
} from './knightMaterials';

test('KNIGHT_PBR_SPECS enforces high-metalness obsidian steel and emissive crimson cracks', () => {
  assert.equal(KNIGHT_PBR_SPECS.obsidianArmor.metalness, 0.9);
  assert.equal(KNIGHT_PBR_SPECS.obsidianArmor.roughness, 0.25);
  assert.equal(KNIGHT_PBR_SPECS.crimsonFissures.emissiveIntensity, 2.5);
  assert.ok(
    KNIGHT_PBR_SPECS.tatteredCape.roughness - KNIGHT_PBR_SPECS.obsidianArmor.roughness >= 0.25,
    'Armor and cloth roughness must separate by at least 0.25'
  );
  assert.equal(STUDIO_LIGHT_RIG.coldCyanRim.color, '#22d3ee');
  assert.equal(STUDIO_LIGHT_RIG.warmCrimsonUnderglow.color, '#ff2442');
});

test('isSoftwareWebGLRenderer accurately identifies software WebGL adapters vs hardware GPUs', () => {
  assert.equal(isSoftwareWebGLRenderer('Google SwiftShader (ANGLE)'), true);
  assert.equal(isSoftwareWebGLRenderer('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
  assert.equal(isSoftwareWebGLRenderer('NVIDIA GeForce RTX 4070/PCIe/SSE2'), false);
  assert.equal(isSoftwareWebGLRenderer('Apple M3 Pro'), false);
});

test('cape cloth vertex sine-wave physics pins collar and animates hem continuously', () => {
  const collar = computeCapeClothVertexOffset(0.5, 1.0, 2.4);
  assert.equal(collar.dx, 0);
  assert.equal(collar.dy, 0);
  assert.equal(collar.dz, 0);

  const hemT0 = computeCapeClothVertexOffset(0.5, 0.0, 0.0);
  const hemT1 = computeCapeClothVertexOffset(0.5, 0.0, 1.2);
  assert.notEqual(hemT0.dz, 0);
  assert.notEqual(hemT0.dz, hemT1.dz);

  const geo = new THREE.PlaneGeometry(1.2, 2.0, 4, 6);
  const rest = new Float32Array(geo.attributes.position.array);
  updateCapeClothVertices(geo, rest, 1.5);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  // Top row (v = 1) must stay pinned at rest z
  assert.equal(pos.getZ(0), rest[2]);
  // Bottom row (v = 0) must billow off rest position
  const lastIdx = pos.count - 1;
  assert.notEqual(pos.getZ(lastIdx), rest[lastIdx * 3 + 2]);
  geo.dispose();
});
