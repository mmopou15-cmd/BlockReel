import * as THREE from 'three';
import { FaceId } from '../types';

export function createFaceTexture(face: FaceId, skinHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const eyeY = 104;
  const eyeOffset = 38;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (face === 'shades') {
    // Classic sleek black blocky shades with glossy white highlight
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(54, 84, 62, 42);
    ctx.fillRect(140, 84, 62, 42);
    ctx.fillRect(114, 92, 28, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(64, 90);
    ctx.lineTo(80, 90);
    ctx.lineTo(64, 118);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(150, 90);
    ctx.lineTo(166, 90);
    ctx.lineTo(150, 118);
    ctx.closePath();
    ctx.fill();
    // Smirk
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(98, 168);
    ctx.quadraticCurveTo(132, 184, 164, 160);
    ctx.stroke();
  } else {
    // Eyes
    ctx.fillStyle = '#111827';
    if (face === 'smile') {
      ctx.beginPath();
      ctx.ellipse(cx - eyeOffset, eyeY, 10, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + eyeOffset, eyeY, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - eyeOffset - 3, eyeY - 4, 3.5, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffset - 3, eyeY - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Smile
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(cx, 126, 46, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
    } else if (face === 'blush') {
      // Sparkling eyes + rosy pink cheeks (viral Roblox storytelling crush face)
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(cx - eyeOffset, eyeY + 2, 13, 17, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + eyeOffset, eyeY + 2, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - eyeOffset - 4, eyeY - 4, 5, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffset - 4, eyeY - 4, 5, 0, Math.PI * 2);
      ctx.arc(cx - eyeOffset + 4, eyeY + 7, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffset + 4, eyeY + 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Rosy blush ovals
      ctx.fillStyle = 'rgba(244, 63, 114, 0.52)';
      ctx.beginPath();
      ctx.ellipse(cx - eyeOffset - 22, eyeY + 28, 20, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + eyeOffset + 22, eyeY + 28, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      // Blush hash marks
      ctx.strokeStyle = 'rgba(244, 63, 114, 0.72)';
      ctx.lineWidth = 3;
      [-1, 1].forEach((side) => {
        const bx = cx + side * (eyeOffset + 22);
        ctx.beginPath();
        ctx.moveTo(bx - 6, eyeY + 24);
        ctx.lineTo(bx - 10, eyeY + 32);
        ctx.moveTo(bx + 2, eyeY + 24);
        ctx.lineTo(bx - 2, eyeY + 32);
        ctx.stroke();
      });
      // Cute shy wavy smile
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx - 10, 152, 12, Math.PI * 0.1, Math.PI * 0.9);
      ctx.arc(cx + 10, 152, 12, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    } else if (face === 'determined') {
      ctx.beginPath();
      ctx.ellipse(cx - eyeOffset, eyeY + 4, 10, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + eyeOffset, eyeY + 4, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Angled eyebrows
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cx - eyeOffset - 20, eyeY - 18);
      ctx.lineTo(cx - eyeOffset + 16, eyeY - 6);
      ctx.moveTo(cx + eyeOffset + 20, eyeY - 18);
      ctx.lineTo(cx + eyeOffset - 16, eyeY - 6);
      ctx.stroke();
      // Confident smirk
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(94, 168);
      ctx.quadraticCurveTo(132, 180, 164, 158);
      ctx.stroke();
    } else if (face === 'shocked') {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(cx - eyeOffset, eyeY, 15, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffset, eyeY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - eyeOffset - 4, eyeY - 5, 5, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffset - 4, eyeY - 5, 5, 0, Math.PI * 2);
      ctx.fill();
      // High brows
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx - eyeOffset, eyeY - 22, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + eyeOffset, eyeY - 22, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Open O mouth
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.ellipse(cx, 166, 22, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(cx, 178, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (face === 'laugh') {
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx - eyeOffset, eyeY + 8, 16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + eyeOffset, eyeY + 8, 16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      // Big open grin
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(82, 144);
      ctx.lineTo(174, 144);
      ctx.quadraticCurveTo(174, 196, 128, 196);
      ctx.quadraticCurveTo(82, 196, 82, 144);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(88, 148, 80, 14);
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.ellipse(cx, 184, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // fierce
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(cx - eyeOffset - 18, eyeY - 12);
      ctx.lineTo(cx - eyeOffset + 18, eyeY + 4);
      ctx.lineTo(cx - eyeOffset + 10, eyeY + 18);
      ctx.lineTo(cx - eyeOffset - 16, eyeY + 10);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + eyeOffset + 18, eyeY - 12);
      ctx.lineTo(cx + eyeOffset - 18, eyeY + 4);
      ctx.lineTo(cx + eyeOffset - 10, eyeY + 18);
      ctx.lineTo(cx + eyeOffset + 16, eyeY + 10);
      ctx.closePath();
      ctx.fill();

      // White glowing iris flecks
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - eyeOffset, eyeY + 6, 4, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffset, eyeY + 6, 4, 0, Math.PI * 2);
      ctx.fill();

      // Gritted teeth mouth
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(92, 152, 72, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(94, 165);
      ctx.lineTo(162, 165);
      ctx.moveTo(116, 153);
      ctx.lineTo(116, 177);
      ctx.moveTo(140, 153);
      ctx.lineTo(140, 177);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStudTexture(
  baseHex: string,
  highlightHex: string,
  shadowHex: string,
  repeat = 16,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const cells = 2;
  const cell = size / cells;
  for (let gx = 0; gx < cells; gx += 1) {
    for (let gy = 0; gy < cells; gy += 1) {
      const cx = gx * cell + cell / 2;
      const cy = gy * cell + cell / 2;

      // Subtle bevel square
      ctx.strokeStyle = shadowHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);

      // Stud shadow rim
      ctx.fillStyle = shadowHex;
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, cell * 0.27, 0, Math.PI * 2);
      ctx.fill();

      // Stud body
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.26, 0, Math.PI * 2);
      ctx.fill();

      // Stud top highlight
      ctx.strokeStyle = highlightHex;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, cell * 0.22, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();

      // Inner stud face
      ctx.fillStyle = highlightHex;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 3, cell * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodPlankTexture(repeat = 6, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9E6E43';
  ctx.fillRect(0, 0, size, size);

  const plankCount = 4;
  const h = size / plankCount;
  const tones = ['#A67346', '#94633B', '#AB7B4F', '#8B5B35'];
  for (let i = 0; i < plankCount; i += 1) {
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(0, i * h, size, h - 3);
    // Subtle grain streaks
    ctx.fillStyle = 'rgba(60,34,14,0.12)';
    for (let g = 0; g < 6; g += 1) {
      ctx.fillRect(0, i * h + 6 + g * 9, size, 2);
    }
    ctx.fillStyle = '#52341D';
    ctx.fillRect(0, (i + 1) * h - 3, size, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createConcreteTileTexture(repeat = 8, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#525866';
  ctx.fillRect(0, 0, size, size);

  // Subtle noise speckles
  for (let i = 0; i < 650; i += 1) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const alpha = (i % 5) * 0.025 + 0.03;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.strokeStyle = 'rgba(18,22,28,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCheckerTexture(repeat = 4, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPoolTileTexture(repeatX = 6, repeatY = 4, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#22B8E8';
  ctx.fillRect(0, 0, size, size);

  // Bright caustic diamond highlights
  ctx.strokeStyle = 'rgba(215, 250, 255, 0.55)';
  ctx.lineWidth = 6;
  const cells = 4;
  const cell = size / cells;
  for (let gx = 0; gx < cells; gx += 1) {
    for (let gy = 0; gy < cells; gy += 1) {
      const cx = gx * cell + cell / 2;
      const cy = gy * cell + cell / 2;
      ctx.fillStyle = (gx + gy) % 2 === 0 ? 'rgba(14, 165, 233, 0.25)' : 'rgba(56, 224, 248, 0.28)';
      ctx.fillRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.34, 0, Math.PI * 1.4);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= cells; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size);
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size, i * cell);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDeckTileTexture(repeat = 10, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#E8EEF5';
  ctx.fillRect(0, 0, size, size);

  const cells = 2;
  const cell = size / cells;
  for (let gx = 0; gx < cells; gx += 1) {
    for (let gy = 0; gy < cells; gy += 1) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#EEF3F8' : '#E2E9F2';
      ctx.fillRect(gx * cell + 3, gy * cell + 3, cell - 6, cell - 6);
    }
  }

  ctx.strokeStyle = '#C6D1DE';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createNameTagTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const w = 256;
  const h = 72;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(15, 20, 30, 0.82)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 10, w - 28, h - 20, 22);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 32px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

