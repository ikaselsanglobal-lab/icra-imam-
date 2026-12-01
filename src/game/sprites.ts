import { BonusZone, ImamOutfit, NpcEntity, PrayerId } from './types';
import { SkyPalette } from './prayerTimes';

export const WORLD_MIN_X = -1750;
export const WORLD_MAX_X = 1750;
export const MOSQUE_X = 0;
export const GROUND_Y = 224; // Virtual canvas height is 270

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  cameraX: number,
  time: number,
  palette: SkyPalette
) {
  // 3-band dithered retro sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyHorizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, vw, GROUND_Y);

  // Twinkling pixel stars
  if (palette.starAlpha > 0.02) {
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97 + 23) % (vw + 60)) - 20 - ((cameraX * 0.03) % vw);
      const wx = ((sx % vw) + vw) % vw;
      const sy = (i * 41 + 11) % 105;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 2.6 + i * 1.9);
      ctx.fillStyle = `rgba(255, 248, 224, ${(palette.starAlpha * twinkle).toFixed(2)})`;
      ctx.fillRect(Math.round(wx), Math.round(sy), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
  }

  // Sun or Crescent Moon
  const cx = Math.round(vw * palette.celestialXRatio);
  const cy = Math.round(GROUND_Y * palette.celestialYRatio);
  if (palette.celestialType === 'sun') {
    px(ctx, cx - 10, cy - 10, 20, 20, 'rgba(255, 228, 130, 0.22)');
    px(ctx, cx - 7, cy - 7, 14, 14, '#ffe57f');
    px(ctx, cx - 5, cy - 5, 10, 10, '#fff7cc');
  } else {
    px(ctx, cx - 7, cy - 7, 14, 14, 'rgba(245, 242, 210, 0.16)');
    px(ctx, cx - 5, cy - 5, 10, 10, '#f5efd0');
    px(ctx, cx - 2, cy - 6, 8, 9, palette.skyTop);
  }

  // Drifting pixel clouds
  for (let i = 0; i < 6; i++) {
    const baseCloudX = ((i * 155 + time * (4 + (i % 3) * 1.5) - cameraX * 0.08) % (vw + 120) + (vw + 120)) % (vw + 120) - 60;
    const cloudY = 22 + (i % 3) * 20;
    const cloudColor = palette.starAlpha > 0.5 ? 'rgba(92, 110, 150, 0.25)' : 'rgba(255, 250, 240, 0.55)';
    px(ctx, baseCloudX, cloudY, 26, 6, cloudColor);
    px(ctx, baseCloudX + 5, cloudY - 4, 14, 4, cloudColor);
    px(ctx, baseCloudX + 12, cloudY - 2, 16, 4, cloudColor);
  }

  // Distant Anatolian hills (parallax 0.16)
  ctx.fillStyle = palette.hillFar;
  for (let x = -40; x < vw + 60; x += 24) {
    const worldSample = Math.floor((x + cameraX * 0.16) / 24);
    const h = 38 + Math.round(Math.sin(worldSample * 0.45) * 14 + Math.cos(worldSample * 0.2) * 8);
    ctx.fillRect(Math.round(x - ((cameraX * 0.16) % 24)), GROUND_Y - 58 - h, 26, h + 60);
  }

  // Midground Turkish apartment blocks (parallax 0.42)
  const blockWidth = 46;
  const startIdx = Math.floor((cameraX * 0.42 - 100) / blockWidth);
  const endIdx = Math.ceil((cameraX * 0.42 + vw + 100) / blockWidth);
  for (let idx = startIdx; idx <= endIdx; idx++) {
    const hash = Math.abs((idx * 73856093) ^ 19349663);
    const bx = Math.round(idx * blockWidth - cameraX * 0.42);
    const bh = 44 + (hash % 46);
    const bw = 34 + (hash % 10);
    const by = GROUND_Y - 26 - bh;

    // Building body
    px(ctx, bx, by, bw, bh + 26, palette.buildingTint);
    // Terracotta pitched roof or flat roof parapet
    px(ctx, bx - 1, by - 4, bw + 2, 4, hash % 2 === 0 ? '#7c3f34' : '#4a5568');
    // Satellite dish on some roofs
    if (hash % 3 === 0) {
      px(ctx, bx + bw - 8, by - 9, 2, 5, '#94a3b8');
      px(ctx, bx + bw - 10, by - 11, 5, 3, '#cbd5e1');
    }
    // Apartment windows
    const cols = Math.max(2, Math.floor((bw - 8) / 9));
    const rows = Math.max(2, Math.floor((bh - 10) / 11));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const winSeed = (hash + r * 17 + c * 31) % 10;
        const lit = winSeed < Math.round(palette.windowGlow * 8);
        const wx = bx + 5 + c * 9;
        const wy = by + 6 + r * 11;
        px(ctx, wx, wy, 5, 6, lit ? '#fcd34d' : 'rgba(15, 23, 42, 0.45)');
      }
    }
  }

  // Ground sidewalk & asphalt road
  px(ctx, 0, GROUND_Y - 24, vw, 10, '#6e6a64'); // Back curb/wall
  px(ctx, 0, GROUND_Y - 14, vw, 18, '#9b9488'); // Cobblestone sidewalk
  px(ctx, 0, GROUND_Y + 4, vw, 3, '#c7c1b6'); // Curb highlight
  px(ctx, 0, GROUND_Y + 7, vw, vh - (GROUND_Y + 7), '#2c303a'); // Asphalt road

  // Sidewalk tile seams & road dashes
  const tileStart = Math.floor((cameraX - 40) / 20) * 20;
  for (let wx = tileStart; wx < cameraX + vw + 40; wx += 20) {
    const sx = Math.round(wx - cameraX);
    px(ctx, sx, GROUND_Y - 14, 1, 18, 'rgba(40, 36, 32, 0.22)');
  }
  const dashStart = Math.floor((cameraX - 60) / 48) * 48;
  for (let wx = dashStart; wx < cameraX + vw + 60; wx += 48) {
    const sx = Math.round(wx - cameraX);
    px(ctx, sx, GROUND_Y + 23, 24, 3, '#d6b656');
  }
}

export function drawStreetLamps(
  ctx: CanvasRenderingContext2D,
  vw: number,
  cameraX: number,
  palette: SkyPalette
) {
  for (let wx = -1680; wx <= 1680; wx += 280) {
    if (Math.abs(wx - MOSQUE_X) < 120) continue;
    const sx = Math.round(wx - cameraX);
    if (sx < -40 || sx > vw + 40) continue;

    // Pole
    px(ctx, sx, GROUND_Y - 76, 3, 64, '#363c48');
    px(ctx, sx - 2, GROUND_Y - 14, 7, 4, '#242933');
    px(ctx, sx - 6, GROUND_Y - 78, 12, 3, '#363c48');
    // Lamp bulb
    px(ctx, sx - 7, GROUND_Y - 75, 5, 3, palette.lampAlpha > 0.2 ? '#fef08a' : '#94a3b8');

    if (palette.lampAlpha > 0.08) {
      ctx.fillStyle = `rgba(254, 240, 138, ${(palette.lampAlpha * 0.16).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(sx - 5, GROUND_Y - 72);
      ctx.lineTo(sx - 28, GROUND_Y + 4);
      ctx.lineTo(sx + 18, GROUND_Y + 4);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  vw: number,
  cameraX: number,
  time: number,
  palette: SkyPalette,
  zones: BonusZone[],
  prayerName: string,
  deliveredCount: number
) {
  // 1. KAFE (x = -1480)
  drawKafe(ctx, -1480 - cameraX, vw, time, palette);

  // 2. MAHALLE PARKI - SİNCAN PARKI (x = -860)
  drawSincanPark(ctx, -860 - cameraX, vw, time, palette);

  // 3. BAKKAL & ÇAY OCAĞI (x = -380)
  drawBakkal(ctx, -380 - cameraX, vw, palette);

  // 4. MERKEZ MAHALLE CAMİİ (x = 0)
  drawMosque(ctx, MOSQUE_X - cameraX, vw, time, palette, prayerName, deliveredCount);

  // 5. FIRIN & MANAV (x = +420)
  drawFirinManav(ctx, 420 - cameraX, vw, palette);

  // 6. BASKETBOL SAHASI (x = +920)
  drawBasketballCourt(ctx, 920 - cameraX, vw, time, palette);

  // 7. HALI SAHA (x = +1500)
  drawHaliSaha(ctx, 1500 - cameraX, vw, time, palette);

  // Draw glowing active Bonus Zone overhead markers
  for (const zone of zones) {
    if (!zone.active || zone.cleared) continue;
    const sx = Math.round(zone.x - cameraX);
    if (sx < -120 || sx > vw + 120) continue;
    const bob = Math.round(Math.sin(time * 5 + zone.x) * 3);
    const markerY = GROUND_Y - 122 + bob;

    ctx.font = 'bold 7px "Silkscreen", monospace';
    const text = `★ ${zone.label}`;
    const tw = ctx.measureText(text).width;
    px(ctx, sx - tw / 2 - 5, markerY - 8, tw + 10, 12, '#0f172a');
    px(ctx, sx - tw / 2 - 4, markerY - 7, tw + 8, 10, '#f59e0b');
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(text, sx, markerY);
    // Downward arrow
    px(ctx, sx - 3, markerY + 4, 6, 2, '#f59e0b');
    px(ctx, sx - 1, markerY + 6, 2, 2, '#f59e0b');
  }
}

function drawMosque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  vw: number,
  time: number,
  palette: SkyPalette,
  prayerName: string,
  deliveredCount: number
) {
  if (cx < -180 || cx > vw + 180) return;

  // Courtyard carpet & stone base
  px(ctx, cx - 92, GROUND_Y - 14, 184, 16, '#d8ceb8');
  px(ctx, cx - 86, GROUND_Y - 12, 172, 12, '#c9bda4');

  // Minaret (left side of mosque)
  const mx = cx - 72;
  px(ctx, mx - 7, GROUND_Y - 78, 14, 64, '#ebe4d3');
  px(ctx, mx - 5, GROUND_Y - 146, 10, 68, '#f2ecde');
  // Şerefe (balcony)
  px(ctx, mx - 10, GROUND_Y - 118, 20, 6, '#d4c9b0');
  px(ctx, mx - 8, GROUND_Y - 121, 16, 3, '#c7b899');
  if (palette.mahyaLit) {
    for (let i = -8; i <= 8; i += 4) {
      px(ctx, mx + i, GROUND_Y - 119, 2, 2, '#fde047');
    }
  }
  // Minaret spire (külah)
  for (let i = 0; i < 16; i++) {
    const w = Math.max(2, 10 - Math.floor(i * 0.6));
    px(ctx, mx - w / 2, GROUND_Y - 146 - i, w, 1, '#58697a');
  }
  // Golden crescent alem (Hilal)
  px(ctx, mx - 1, GROUND_Y - 164, 2, 3, '#f59e0b');
  px(ctx, mx - 3, GROUND_Y - 170, 2, 6, '#fbbf24');
  px(ctx, mx - 2, GROUND_Y - 171, 4, 2, '#fde047');
  px(ctx, mx - 2, GROUND_Y - 166, 4, 2, '#fbbf24');

  // Second minaret (right side for Mahya cable!)
  const rx = cx + 72;
  px(ctx, rx - 7, GROUND_Y - 78, 14, 64, '#ebe4d3');
  px(ctx, rx - 5, GROUND_Y - 146, 10, 68, '#f2ecde');
  px(ctx, rx - 10, GROUND_Y - 118, 20, 6, '#d4c9b0');
  if (palette.mahyaLit) {
    for (let i = -8; i <= 8; i += 4) {
      px(ctx, rx + i, GROUND_Y - 119, 2, 2, '#fde047');
    }
  }
  for (let i = 0; i < 16; i++) {
    const w = Math.max(2, 10 - Math.floor(i * 0.6));
    px(ctx, rx - w / 2, GROUND_Y - 146 - i, w, 1, '#58697a');
  }
  px(ctx, rx - 1, GROUND_Y - 164, 2, 3, '#f59e0b');
  px(ctx, rx - 3, GROUND_Y - 170, 2, 6, '#fbbf24');
  px(ctx, rx - 2, GROUND_Y - 171, 4, 2, '#fde047');
  px(ctx, rx - 2, GROUND_Y - 166, 4, 2, '#fbbf24');

  // Mahya glowing banner between minarets
  ctx.strokeStyle = 'rgba(20, 25, 35, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mx + 5, GROUND_Y - 134);
  ctx.lineTo(rx - 5, GROUND_Y - 134);
  ctx.stroke();

  if (palette.mahyaLit) {
    const pulse = 0.8 + 0.2 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(254, 240, 138, ${pulse.toFixed(2)})`;
    ctx.font = 'bold 6px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(prayerName.toUpperCase(), cx, GROUND_Y - 136);
  }

  // Main Mosque Wall
  px(ctx, cx - 58, GROUND_Y - 70, 116, 56, '#ede6d6');
  px(ctx, cx - 58, GROUND_Y - 70, 116, 4, '#d6ccb4');
  // Decorative stone stripes
  for (let sy = GROUND_Y - 62; sy < GROUND_Y - 18; sy += 12) {
    px(ctx, cx - 56, sy, 112, 1, 'rgba(140, 126, 102, 0.28)');
  }

  // Central Dome
  for (let i = 0; i < 28; i++) {
    const frac = i / 28;
    const halfW = Math.round(42 * Math.sqrt(1 - frac * frac));
    px(ctx, cx - halfW, GROUND_Y - 70 - i, halfW * 2, 1, i % 5 === 0 ? '#687a8c' : '#556778');
  }
  // Golden Dome Crescent Alem (Hilal)
  px(ctx, cx - 1, GROUND_Y - 101, 2, 4, '#f59e0b');
  px(ctx, cx - 4, GROUND_Y - 110, 3, 9, '#fbbf24');
  px(ctx, cx - 2, GROUND_Y - 112, 5, 2, '#fde047');
  px(ctx, cx - 2, GROUND_Y - 103, 5, 2, '#fbbf24');
  px(ctx, cx + 2, GROUND_Y - 111, 2, 2, '#fde047');
  px(ctx, cx + 2, GROUND_Y - 104, 2, 2, '#fbbf24');

  // Arched Mosque Windows
  const winOffsets = [-42, -26, 26, 42];
  for (const ox of winOffsets) {
    px(ctx, cx + ox - 4, GROUND_Y - 52, 8, 14, palette.windowGlow > 0.3 ? '#fde68a' : '#2c4a5e');
    px(ctx, cx + ox - 3, GROUND_Y - 54, 6, 3, palette.windowGlow > 0.3 ? '#fef08a' : '#2c4a5e');
    px(ctx, cx + ox - 4, GROUND_Y - 46, 8, 1, '#947e60');
  }

  // Main Mosque Entrance Portal (Glowing welcome area)
  px(ctx, cx - 16, GROUND_Y - 50, 32, 36, '#cbbda0');
  px(ctx, cx - 12, GROUND_Y - 44, 24, 30, '#123d2d'); // Emerald interior glow
  px(ctx, cx - 9, GROUND_Y - 41, 18, 27, '#1b5e43');
  // Warm interior chandelier light
  px(ctx, cx - 5, GROUND_Y - 36, 10, 5, 'rgba(253, 224, 71, 0.45)');
  // Emerald welcome carpet on courtyard steps
  px(ctx, cx - 18, GROUND_Y - 14, 36, 14, '#15803d');
  px(ctx, cx - 16, GROUND_Y - 12, 32, 10, '#16a34a');
  px(ctx, cx - 14, GROUND_Y - 10, 28, 1, '#facc15');

  // Mosque Signboard
  px(ctx, cx - 34, GROUND_Y - 66, 68, 10, '#14532d');
  px(ctx, cx - 33, GROUND_Y - 65, 66, 8, '#166534');
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MAHALLE CAMİİ', cx, GROUND_Y - 59);

  // Small delivered congregation counter badge over door
  if (deliveredCount > 0) {
    px(ctx, cx - 22, GROUND_Y - 82, 44, 10, 'rgba(15, 23, 42, 0.82)');
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 6px "Silkscreen", monospace';
    ctx.fillText(`CEMAAT: ${deliveredCount}`, cx, GROUND_Y - 75);
  }
}

function drawSincanPark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  vw: number,
  time: number,
  palette: SkyPalette
) {
  if (cx < -170 || cx > vw + 170) return;

  // Park grass strip & low stone border
  px(ctx, cx - 115, GROUND_Y - 26, 230, 14, '#2f6d3a');
  px(ctx, cx - 115, GROUND_Y - 28, 230, 3, '#448a4e');

  // Wrought iron fence
  for (let fx = cx - 110; fx <= cx + 110; fx += 10) {
    px(ctx, fx, GROUND_Y - 40, 2, 14, '#24303c');
  }
  px(ctx, cx - 112, GROUND_Y - 38, 224, 2, '#24303c');

  // 3 Pixel Plane Trees (Çınar)
  const treeOffsets = [-82, 0, 82];
  for (const ox of treeOffsets) {
    const tx = cx + ox;
    px(ctx, tx - 4, GROUND_Y - 58, 8, 36, '#5c3d28');
    px(ctx, tx - 22, GROUND_Y - 84, 44, 30, '#22543d');
    px(ctx, tx - 16, GROUND_Y - 94, 32, 22, '#2f855a');
    px(ctx, tx - 10, GROUND_Y - 98, 20, 10, '#38a169');
  }

  // Wooden park bench
  px(ctx, cx - 64, GROUND_Y - 24, 34, 4, '#8b5a2b');
  px(ctx, cx - 64, GROUND_Y - 19, 34, 4, '#a06a38');
  px(ctx, cx - 60, GROUND_Y - 15, 3, 7, '#2d3748');
  px(ctx, cx - 36, GROUND_Y - 15, 3, 7, '#2d3748');

  // Sunflower seed pile on ground where Sincanlı youth squat!
  for (let i = 0; i < 18; i++) {
    const sx = cx - 22 + ((i * 19) % 72);
    const sy = GROUND_Y - 4 + (i % 4);
    px(ctx, sx, sy, 2, 1, i % 2 === 0 ? '#e2e8f0' : '#1e293b');
  }

  // Park signboard
  px(ctx, cx - 36, GROUND_Y - 62, 72, 12, '#1e293b');
  px(ctx, cx - 35, GROUND_Y - 61, 70, 10, '#15803d');
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SİNCAN PARKI', cx, GROUND_Y - 54);
  px(ctx, cx - 2, GROUND_Y - 50, 4, 24, '#334155');

  // Park glow lamp at night
  if (palette.lampAlpha > 0.2) {
    const flicker = 0.9 + 0.1 * Math.sin(time * 9);
    ctx.fillStyle = `rgba(253, 224, 71, ${(0.14 * palette.lampAlpha * flicker).toFixed(2)})`;
    ctx.fillRect(cx - 55, GROUND_Y - 74, 110, 74);
  }
}

function drawKafe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  vw: number,
  time: number,
  palette: SkyPalette
) {
  if (cx < -140 || cx > vw + 140) return;

  // Cafe building facade
  px(ctx, cx - 72, GROUND_Y - 82, 144, 68, '#4a3228');
  px(ctx, cx - 74, GROUND_Y - 86, 148, 6, '#2d1e18');
  // Large warm cafe windows
  const winBg = palette.windowGlow > 0.25 ? '#f59e0b' : '#78909c';
  px(ctx, cx - 60, GROUND_Y - 54, 48, 28, winBg);
  px(ctx, cx + 12, GROUND_Y - 54, 48, 28, winBg);
  // Window frames
  px(ctx, cx - 36, GROUND_Y - 54, 2, 28, '#2d1e18');
  px(ctx, cx + 36, GROUND_Y - 54, 2, 28, '#2d1e18');
  // Cafe doorway
  px(ctx, cx - 10, GROUND_Y - 52, 20, 38, '#261812');
  px(ctx, cx - 7, GROUND_Y - 48, 14, 20, '#fbbf24');

  // Striped awning
  for (let i = 0; i < 12; i++) {
    px(ctx, cx - 72 + i * 12, GROUND_Y - 64, 12, 10, i % 2 === 0 ? '#b91c1c' : '#f8fafc');
  }

  // Neon Coffee Sign
  const neonGlow = 0.8 + 0.2 * Math.sin(time * 6);
  px(ctx, cx - 44, GROUND_Y - 80, 88, 13, '#1e1b2e');
  ctx.fillStyle = `rgba(251, 191, 36, ${neonGlow.toFixed(2)})`;
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GENÇLİK KAFE', cx, GROUND_Y - 71);

  // Sidewalk round table
  px(ctx, cx - 46, GROUND_Y - 22, 18, 3, '#cbd5e1');
  px(ctx, cx - 38, GROUND_Y - 19, 2, 11, '#475569');
  // Steaming coffee cup
  px(ctx, cx - 40, GROUND_Y - 25, 4, 3, '#ffffff');
  const steamOff = Math.round(Math.sin(time * 5) * 1);
  px(ctx, cx - 39 + steamOff, GROUND_Y - 29, 1, 3, 'rgba(255,255,255,0.65)');
}

function drawBakkal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  vw: number,
  palette: SkyPalette
) {
  if (cx < -110 || cx > vw + 110) return;

  px(ctx, cx - 48, GROUND_Y - 68, 96, 54, '#d9cdb8');
  px(ctx, cx - 50, GROUND_Y - 72, 100, 5, '#7c3f34');
  // Awning
  for (let i = 0; i < 8; i++) {
    px(ctx, cx - 48 + i * 12, GROUND_Y - 52, 12, 8, i % 2 === 0 ? '#0f766e' : '#f8fafc');
  }
  // Shop window & door
  px(ctx, cx - 38, GROUND_Y - 42, 34, 24, palette.windowGlow > 0.3 ? '#fde68a' : '#64748b');
  px(ctx, cx + 8, GROUND_Y - 44, 22, 30, '#5c3a21');
  // Sign
  px(ctx, cx - 36, GROUND_Y - 66, 72, 11, '#0f766e');
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BAKKAL & ÇAY', cx, GROUND_Y - 58);

  // Wooden tea tabure stools
  px(ctx, cx - 30, GROUND_Y - 15, 8, 3, '#8b5a2b');
  px(ctx, cx - 29, GROUND_Y - 12, 2, 5, '#6b4226');
  px(ctx, cx - 25, GROUND_Y - 12, 2, 5, '#6b4226');
}

function drawFirinManav(
  ctx: CanvasRenderingContext2D,
  cx: number,
  vw: number,
  palette: SkyPalette
) {
  if (cx < -110 || cx > vw + 110) return;

  px(ctx, cx - 48, GROUND_Y - 68, 96, 54, '#e6d3b3');
  px(ctx, cx - 50, GROUND_Y - 72, 100, 5, '#9a3412');
  for (let i = 0; i < 8; i++) {
    px(ctx, cx - 48 + i * 12, GROUND_Y - 52, 12, 8, i % 2 === 0 ? '#d97706' : '#fef3c7');
  }
  px(ctx, cx - 38, GROUND_Y - 42, 36, 22, palette.windowGlow > 0.3 ? '#fed7aa' : '#78716c');
  px(ctx, cx + 10, GROUND_Y - 44, 22, 30, '#78350f');
  px(ctx, cx - 36, GROUND_Y - 66, 72, 11, '#9a3412');
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FIRIN & MANAV', cx, GROUND_Y - 58);

  // Tomato & pepper crates
  px(ctx, cx - 36, GROUND_Y - 19, 14, 9, '#92400e');
  px(ctx, cx - 34, GROUND_Y - 21, 10, 3, '#dc2626');
  px(ctx, cx - 18, GROUND_Y - 19, 14, 9, '#92400e');
  px(ctx, cx - 16, GROUND_Y - 21, 10, 3, '#16a34a');
}

function drawBasketballCourt(
  ctx: CanvasRenderingContext2D,
  cx: number,
  vw: number,
  time: number,
  palette: SkyPalette
) {
  if (cx < -160 || cx > vw + 160) return;

  // Chain-link fence backdrop
  px(ctx, cx - 95, GROUND_Y - 74, 190, 60, 'rgba(30, 41, 59, 0.32)');
  for (let x = cx - 95; x <= cx + 95; x += 12) {
    px(ctx, x, GROUND_Y - 74, 1, 60, 'rgba(148, 163, 184, 0.35)');
  }
  for (let y = GROUND_Y - 74; y <= GROUND_Y - 14; y += 12) {
    px(ctx, cx - 95, y, 190, 1, 'rgba(148, 163, 184, 0.35)');
  }
  px(ctx, cx - 96, GROUND_Y - 76, 192, 3, '#64748b');

  // Painted court floor strip
  px(ctx, cx - 92, GROUND_Y - 16, 184, 16, '#b45309');
  px(ctx, cx - 72, GROUND_Y - 14, 144, 12, '#0369a1');
  px(ctx, cx - 2, GROUND_Y - 14, 4, 12, '#f8fafc');

  // Basketball hoop pole (right side of court)
  const hx = cx + 68;
  px(ctx, hx, GROUND_Y - 82, 4, 68, '#475569');
  px(ctx, hx - 12, GROUND_Y - 82, 14, 3, '#475569');
  // Backboard
  px(ctx, hx - 14, GROUND_Y - 90, 4, 18, '#f8fafc');
  px(ctx, hx - 14, GROUND_Y - 84, 4, 6, '#dc2626');
  // Orange rim & net
  px(ctx, hx - 22, GROUND_Y - 78, 9, 2, '#f97316');
  px(ctx, hx - 21, GROUND_Y - 76, 7, 5, 'rgba(248, 250, 252, 0.72)');

  // Animated bouncing basketball near center
  const bounce = Math.abs(Math.sin(time * 5.2)) * 18;
  const bx = cx + 10 + Math.sin(time * 1.6) * 20;
  const by = GROUND_Y - 16 - bounce;
  px(ctx, bx - 3, by - 3, 6, 6, '#ea580c');
  px(ctx, bx - 1, by - 3, 2, 6, '#7c2d12');

  // Sign
  px(ctx, cx - 44, GROUND_Y - 88, 88, 11, '#0c4a6e');
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BASKETBOL SAHASI', cx, GROUND_Y - 80);

  if (palette.floodlightsLit) {
    ctx.fillStyle = 'rgba(255, 250, 210, 0.10)';
    ctx.fillRect(cx - 90, GROUND_Y - 74, 180, 74);
  }
}

function drawHaliSaha(
  ctx: CanvasRenderingContext2D,
  cx: number,
  vw: number,
  time: number,
  palette: SkyPalette
) {
  if (cx < -170 || cx > vw + 170) return;

  // Netting cage
  px(ctx, cx - 108, GROUND_Y - 80, 216, 66, 'rgba(15, 23, 42, 0.35)');
  for (let x = cx - 108; x <= cx + 108; x += 14) {
    px(ctx, x, GROUND_Y - 80, 1, 66, 'rgba(34, 197, 94, 0.3)');
  }
  for (let y = GROUND_Y - 80; y <= GROUND_Y - 14; y += 14) {
    px(ctx, cx - 108, y, 216, 1, 'rgba(34, 197, 94, 0.25)');
  }
  px(ctx, cx - 108, GROUND_Y - 82, 216, 3, '#15803d');

  // Striped Astro-turf pitch
  for (let i = 0; i < 12; i++) {
    px(ctx, cx - 108 + i * 18, GROUND_Y - 16, 18, 16, i % 2 === 0 ? '#16a34a' : '#22c55e');
  }
  px(ctx, cx - 104, GROUND_Y - 12, 208, 2, 'rgba(255,255,255,0.7)');

  // White Football Goalposts
  px(ctx, cx - 96, GROUND_Y - 40, 3, 26, '#f8fafc');
  px(ctx, cx - 96, GROUND_Y - 40, 14, 3, '#f8fafc');
  px(ctx, cx + 93, GROUND_Y - 40, 3, 26, '#f8fafc');
  px(ctx, cx + 82, GROUND_Y - 40, 14, 3, '#f8fafc');

  // Tall Floodlight Towers
  for (const fx of [cx - 106, cx + 102]) {
    px(ctx, fx, GROUND_Y - 114, 4, 100, '#475569');
    px(ctx, fx - 5, GROUND_Y - 118, 14, 7, '#1e293b');
    px(ctx, fx - 4, GROUND_Y - 117, 12, 5, palette.floodlightsLit ? '#fef9c3' : '#94a3b8');
    if (palette.floodlightsLit) {
      ctx.fillStyle = 'rgba(254, 249, 195, 0.14)';
      ctx.beginPath();
      ctx.moveTo(fx + 2, GROUND_Y - 112);
      ctx.lineTo(cx - 80, GROUND_Y + 4);
      ctx.lineTo(cx + 80, GROUND_Y + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Rolling pixel football
  const ballX = cx + Math.sin(time * 2.4) * 44;
  px(ctx, ballX - 3, GROUND_Y - 15, 5, 5, '#ffffff');
  px(ctx, ballX - 2, GROUND_Y - 14, 2, 2, '#0f172a');

  // Signboard
  px(ctx, cx - 44, GROUND_Y - 94, 88, 11, '#14532d');
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('YILDIZ HALI SAHA', cx, GROUND_Y - 86);
}

/**
 * Draws İcra İmamı in his 3 distinct authentic outfits:
 * 1) normal: Blue-and-white checkered shirt (rolled sleeves), beard, sunglasses perched on head (photo 1)
 * 2) motorcycle: Neon-yellow & black motorcycle jacket, black gloves, dark street motorcycle (photo 2)
 * 3) cubbe: Traditional flowing white & emerald-gold imam robe + sarık (in mosque)
 */
export function drawImam(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  facing: 1 | -1,
  outfit: ImamOutfit,
  animTime: number,
  isMoving: boolean,
  invitePulse: number,
  isDarkTime: boolean
) {
  ctx.save();
  ctx.translate(Math.round(screenX), Math.round(screenY));
  if (facing === -1) {
    ctx.scale(-1, 1);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(outfit === 'motorcycle' ? -18 : -9, -2, outfit === 'motorcycle' ? 36 : 18, 4);

  if (outfit === 'motorcycle') {
    drawImamOnMotorcycle(ctx, animTime, isMoving, isDarkTime);
  } else if (outfit === 'cubbe') {
    drawImamInCubbe(ctx, animTime, isMoving);
  } else {
    drawImamNormal(ctx, animTime, isMoving);
  }

  ctx.restore();

  // Expanding friendly soundwave ring when inviting
  if (invitePulse > 0) {
    const p = 1 - invitePulse;
    const radius = 12 + p * 54;
    ctx.strokeStyle = outfit === 'motorcycle'
      ? `rgba(216, 245, 34, ${(invitePulse * 0.9).toFixed(2)})`
      : `rgba(251, 191, 36, ${(invitePulse * 0.85).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(Math.round(screenX), Math.round(screenY - 18), Math.round(radius), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawImamNormal(ctx: CanvasRenderingContext2D, animTime: number, isMoving: boolean) {
  const stride = isMoving ? Math.sin(animTime * 15) * 3.5 : 0;
  const bob = isMoving ? Math.abs(Math.cos(animTime * 15)) * 2 : Math.sin(animTime * 3) * 0.5;
  const y = -bob;

  // Legs (dark trousers + shoes)
  px(ctx, -4 + stride, y - 12, 4, 10, '#1e293b');
  px(ctx, 1 - stride, y - 12, 4, 10, '#0f172a');
  px(ctx, -4 + stride, y - 3, 5, 3, '#111827');
  px(ctx, 1 - stride, y - 3, 5, 3, '#111827');

  // Blue-and-white checkered shirt torso (matching uploaded photo 1!)
  px(ctx, -6, y - 24, 12, 13, '#3b5998');
  for (let gx = -6; gx < 6; gx += 2) {
    for (let gy = -24; gy < -11; gy += 2) {
      if ((gx + gy) % 4 === 0) {
        px(ctx, gx, y + gy, 2, 2, '#dbeafe');
      } else {
        px(ctx, gx, y + gy, 1, 1, '#1d4ed8');
      }
    }
  }
  // White shirt buttons down center
  px(ctx, 1, y - 22, 1, 1, '#ffffff');
  px(ctx, 1, y - 18, 1, 1, '#ffffff');
  px(ctx, 1, y - 14, 1, 1, '#ffffff');

  // Rolled-up checkered sleeve & skin forearm swinging
  const armSwing = isMoving ? -stride * 0.8 : 0;
  px(ctx, -8 + armSwing * 0.4, y - 23, 3, 6, '#60a5fa');
  px(ctx, -8 + armSwing * 0.6, y - 17, 3, 4, '#f1c29b');
  px(ctx, 5 - armSwing * 0.4, y - 23, 3, 6, '#3b5998');
  px(ctx, 5 - armSwing * 0.6, y - 17, 3, 4, '#f1c29b');

  // Head + warm skin
  px(ctx, -5, y - 34, 10, 10, '#f1c29b');
  // Hair
  px(ctx, -5, y - 36, 10, 4, '#1c1917');
  px(ctx, -6, y - 34, 2, 5, '#1c1917');
  // Signature full dark beard & smiling mustache (photo 1)
  px(ctx, -4, y - 28, 9, 4, '#1c1917');
  px(ctx, -2, y - 26, 6, 3, '#1c1917');
  // Eye & cheerful smile pixel
  px(ctx, 2, y - 31, 2, 2, '#111827');
  px(ctx, 1, y - 27, 2, 1, '#fde8d7');

  // Sunglasses perched on top of head (iconic detail from photo 1!)
  px(ctx, -4, y - 38, 9, 3, '#0f172a');
  px(ctx, -3, y - 37, 3, 2, '#38bdf8');
  px(ctx, 1, y - 37, 3, 2, '#38bdf8');
}

function drawImamOnMotorcycle(
  ctx: CanvasRenderingContext2D,
  animTime: number,
  isMoving: boolean,
  isDarkTime: boolean
) {
  const rumble = Math.sin(animTime * 40) * (isMoving ? 1 : 0.4);
  const wheelSpin = Math.floor(animTime * (isMoving ? 24 : 4)) % 2;

  // Headlight beam (illuminates dark streets!)
  if (isDarkTime || isMoving) {
    ctx.fillStyle = isDarkTime ? 'rgba(254, 249, 195, 0.24)' : 'rgba(254, 249, 195, 0.11)';
    ctx.beginPath();
    ctx.moveTo(19, -18 + rumble);
    ctx.lineTo(84, -30);
    ctx.lineTo(84, 2);
    ctx.closePath();
    ctx.fill();
  }

  // Rear & Front Tires (Dark touring/naked motorcycle from photo 2)
  for (const wx of [-12, 13]) {
    px(ctx, wx - 5, -10, 10, 10, '#111827');
    px(ctx, wx - 3, -8, 6, 6, '#374151');
    px(ctx, wx - 1, -6, 2, 2, '#9ca3af');
    // Spinning spoke gleam
    if (wheelSpin === 0) {
      px(ctx, wx - 3, -5, 6, 1, '#6b7280');
    } else {
      px(ctx, wx, -8, 1, 6, '#6b7280');
    }
  }

  // Motorcycle frame, engine block & exhaust
  px(ctx, -14, -14 + rumble, 27, 6, '#1f2937');
  px(ctx, -6, -13 + rumble, 12, 6, '#4b5563'); // Metallic engine block
  px(ctx, -16, -9 + rumble, 11, 3, '#6b7280'); // Exhaust pipe
  px(ctx, -17, -9 + rumble, 2, 3, '#374151');
  // Black fuel tank & seat
  px(ctx, -10, -18 + rumble, 11, 4, '#0f172a'); // Seat
  px(ctx, 1, -20 + rumble, 11, 6, '#18181b'); // Tank
  px(ctx, 3, -19 + rumble, 6, 2, '#3f3f46'); // Tank highlight
  // Front fork, handlebar, clear touring windscreen & headlight
  px(ctx, 11, -21 + rumble, 3, 13, '#374151');
  px(ctx, 15, -20 + rumble, 4, 4, '#fef08a'); // Headlight
  px(ctx, 12, -26 + rumble, 3, 6, 'rgba(186, 230, 253, 0.72)'); // Windscreen
  px(ctx, -15, -17 + rumble, 3, 3, '#ef4444'); // Tail light

  // Imam's black riding pants & boots
  px(ctx, -5, -18 + rumble, 5, 10, '#0f172a');
  px(ctx, -1, -11 + rumble, 6, 4, '#111827');

  // Neon-Yellow & Black Motorcycle Riding Jacket (matching uploaded photo 2!)
  const jy = -30 + rumble;
  // Black shoulders & upper yoke
  px(ctx, -7, jy, 13, 5, '#111827');
  // Vibrant high-vis neon-yellow jacket body & center zipper stripe!
  px(ctx, -6, jy + 5, 12, 9, '#d9f91b');
  px(ctx, 1, jy, 3, 14, '#e5ff2b'); // Central neon yellow vertical placket
  // Silver reflective stripe
  px(ctx, -4, jy + 8, 9, 1, '#e2e8f0');
  // Black collar
  px(ctx, -4, jy - 2, 8, 3, '#111827');
  px(ctx, 1, jy - 2, 2, 3, '#d9f91b');

  // Riding arm reaching handlebars + Black Motorcycle Gloves (photo 2!)
  px(ctx, 3, jy + 3, 7, 4, '#111827'); // Black outer sleeve
  px(ctx, 5, jy + 5, 4, 2, '#d9f91b'); // Yellow lower sleeve accent
  px(ctx, 9, jy + 5, 4, 4, '#09090b'); // Black glove gripping bars

  // Bearded Imam Head (determined cool gaze from photo 2)
  px(ctx, -4, jy - 11, 9, 9, '#f1c29b');
  px(ctx, -4, jy - 13, 9, 4, '#1c1917');
  px(ctx, -5, jy - 11, 2, 5, '#1c1917');
  // Beard
  px(ctx, -3, jy - 5, 8, 4, '#1c1917');
  // Eyes
  px(ctx, 2, jy - 8, 2, 2, '#111827');
}

function drawImamInCubbe(ctx: CanvasRenderingContext2D, animTime: number, isMoving: boolean) {
  const stride = isMoving ? Math.sin(animTime * 11) * 2.5 : 0;
  const bob = isMoving ? Math.abs(Math.cos(animTime * 11)) * 1.2 : 0;
  const y = -bob;

  // Shoes peeking beneath robe
  px(ctx, -4 + stride * 0.5, y - 3, 4, 3, '#1f2937');
  px(ctx, 1 - stride * 0.5, y - 3, 4, 3, '#1f2937');

  // Flowing Traditional White/Cream Cübbe
  px(ctx, -7, y - 24, 14, 22, '#f8f5ec');
  px(ctx, -8, y - 14, 16, 12, '#efe9da');
  // Emerald & Gold Front Lapels / Embroidery
  px(ctx, -2, y - 24, 5, 22, '#065f46');
  px(ctx, -1, y - 24, 3, 22, '#10b981');
  px(ctx, -3, y - 24, 1, 21, '#f59e0b');
  px(ctx, 3, y - 24, 1, 21, '#f59e0b');

  // Flowing robe sleeves
  px(ctx, -9, y - 22, 3, 10, '#f8f5ec');
  px(ctx, 6, y - 22, 3, 10, '#f8f5ec');
  px(ctx, -9, y - 13, 3, 2, '#f59e0b');
  px(ctx, 6, y - 13, 3, 2, '#f59e0b');

  // Head & Beard
  px(ctx, -5, y - 34, 10, 10, '#f1c29b');
  px(ctx, -4, y - 28, 9, 4, '#1c1917');
  px(ctx, -2, y - 26, 6, 3, '#1c1917');
  px(ctx, 2, y - 31, 2, 2, '#111827');

  // Crisp White & Gold Imam Sarık (Turban)
  px(ctx, -6, y - 40, 12, 6, '#ffffff');
  px(ctx, -5, y - 42, 10, 3, '#e2e8f0');
  px(ctx, -6, y - 36, 12, 2, '#f59e0b');
}

export function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcEntity,
  cameraX: number,
  time: number
) {
  const sx = Math.round(npc.x - cameraX);
  const sy = Math.round(npc.y - npc.hopY);

  ctx.save();
  ctx.translate(sx, sy);
  if (npc.facing === -1) {
    ctx.scale(-1, 1);
  }

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(-7, -2, 14, 3);

  const isMoving = npc.state === 'following' || npc.state === 'entering_mosque';
  const stride = isMoving ? Math.sin(time * (npc.isYouth ? 14 : 9) + npc.animPhase) * 3 : 0;

  if (npc.kind === 'youth_sincan' && npc.state === 'idle') {
    // ICONIC SİNCANLI KEKO OTURUŞU (Deep Squat + Sunflower Seed Cracking!)
    drawSincanSquatYouth(ctx, npc, time);
  } else if (!npc.isYouth) {
    // Elderly Amca / Teyze
    drawElderlyNpc(ctx, npc, stride);
  } else {
    // Standing / Running Youth
    drawStandingYouth(ctx, npc, stride, time);
  }

  ctx.restore();

  // Visual cue above idle recruitable NPCs (dilemma star or remaining invite dots)
  if (npc.state === 'idle') {
    const bob = Math.round(Math.sin(time * 5 + npc.animPhase) * 2);
    if (npc.dilemmaSide) {
      px(ctx, sx - 8, sy - 46 + bob, 16, 9, npc.isYouth ? '#f59e0b' : '#38bdf8');
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('İKİLEM', sx, sy - 39 + bob);
    } else if (npc.invitesReceived > 0 && npc.invitesReceived < npc.invitesNeeded) {
      // One more invite needed!
      px(ctx, sx - 12, sy - 42 + bob, 24, 9, '#0f172a');
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1 KEZ +', sx, sy - 35 + bob);
    }
  }

  // Dialogue speech bubble
  if (npc.bubbleTimer > 0 && npc.bubbleText) {
    ctx.font = 'bold 6px "Chakra Petch", sans-serif';
    const tw = Math.min(130, ctx.measureText(npc.bubbleText).width + 10);
    const bx = sx - tw / 2;
    const by = sy - 50;
    px(ctx, bx, by, tw, 13, '#fefce8');
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(bx), Math.round(by), Math.round(tw), 13);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(npc.bubbleText, sx, by + 9);
  }
}

function drawSincanSquatYouth(ctx: CanvasRenderingContext2D, npc: NpcEntity, time: number) {
  const crackCycle = Math.sin(time * 8 + npc.animPhase);
  const handRaise = crackCycle > 0.35 ? -3 : 0;

  // Sneakers planted flat on heels
  px(ctx, -7, -4, 5, 4, '#f8fafc');
  px(ctx, 2, -4, 5, 4, '#f8fafc');
  px(ctx, -7, -2, 5, 1, '#0f172a');
  px(ctx, 2, -2, 5, 1, '#0f172a');

  // Deep bent knees / tracksuit squat silhouette (Sincanlı keko oturuşu!)
  px(ctx, -8, -12, 6, 9, '#111827'); // Left bent leg
  px(ctx, 2, -12, 6, 9, '#111827');  // Right bent leg
  // Iconic white tracksuit side stripes
  px(ctx, -7, -11, 1, 7, '#f8fafc');
  px(ctx, 6, -11, 1, 7, '#f8fafc');
  // Low hips resting between heels
  px(ctx, -5, -10, 10, 6, '#1f2937');

  // Tracksuit hoodie torso leaning slightly forward
  px(ctx, -6, -21, 12, 11, npc.shirtColor);
  px(ctx, -5, -20, 2, 9, npc.accentColor); // Stripe
  px(ctx, 3, -20, 2, 9, npc.accentColor);

  // Arms resting over knees & hand cracking sunflower seeds near mouth!
  px(ctx, -7, -17, 4, 6, npc.shirtColor);
  px(ctx, 3, -18 + handRaise, 5, 4, '#f1c29b');
  // Little bag of sunflower seeds held in other hand
  px(ctx, -6, -12, 4, 4, '#fef08a');

  // Head + Buzz/Fade Hair
  px(ctx, -4, -30, 9, 9, '#f1c29b');
  px(ctx, -5, -32, 10, 3, '#1c1917');
  px(ctx, 2, -27, 2, 2, '#111827');
  // Sunflower seed in mouth when cracking!
  if (crackCycle > 0.35) {
    px(ctx, 5, -24, 2, 1, '#e2e8f0');
  }
}

function drawStandingYouth(ctx: CanvasRenderingContext2D, npc: NpcEntity, stride: number, time: number) {
  const bob = Math.abs(stride) * 0.45;
  const y = -bob;

  // Sneakers & Jeans/Shorts
  px(ctx, -4 + stride, y - 11, 3, 9, npc.kind === 'youth_football' || npc.kind === 'youth_basket' ? '#1e293b' : '#334155');
  px(ctx, 1 - stride, y - 11, 3, 9, '#1e293b');
  px(ctx, -4 + stride, y - 3, 5, 3, '#f8fafc');
  px(ctx, 1 - stride, y - 3, 5, 3, '#f8fafc');

  // Hoodie / Jersey
  px(ctx, -5, y - 22, 10, 12, npc.shirtColor);
  px(ctx, -2, y - 20, 4, 6, npc.accentColor);
  // Arms
  px(ctx, -7 + stride * 0.4, y - 20, 2, 7, npc.shirtColor);
  px(ctx, 5 - stride * 0.4, y - 20, 2, 7, npc.shirtColor);

  // Head
  px(ctx, -4, y - 31, 8, 9, '#f1c29b');
  // Stylish spiky/curly youth hair
  px(ctx, -5, y - 33, 10, 3, '#1c1917');
  px(ctx, -3, y - 35, 6, 2, '#1c1917');
  px(ctx, 2, y - 28, 2, 2, '#111827');

  // Idle sport/cafe subtle bounce
  if (npc.state === 'idle' && (npc.kind === 'youth_football' || npc.kind === 'youth_basket')) {
    const idleBounce = Math.sin(time * 6 + npc.animPhase) > 0.5 ? -1 : 0;
    px(ctx, 5, y - 14 + idleBounce, 3, 3, npc.kind === 'youth_basket' ? '#ea580c' : '#f8fafc');
  }
}

function drawElderlyNpc(ctx: CanvasRenderingContext2D, npc: NpcEntity, stride: number) {
  const isAmca = npc.kind === 'elderly_amca';
  const y = -Math.abs(stride) * 0.25;

  if (isAmca) {
    // Trousers & shoes
    px(ctx, -4 + stride * 0.7, y - 11, 3, 9, '#475569');
    px(ctx, 1 - stride * 0.7, y - 11, 3, 9, '#334155');
    px(ctx, -4 + stride * 0.7, y - 3, 4, 3, '#1f2937');
    px(ctx, 1 - stride * 0.7, y - 3, 4, 3, '#1f2937');
    // Knit vest over white shirt
    px(ctx, -5, y - 22, 10, 12, npc.shirtColor);
    px(ctx, -1, y - 22, 2, 11, '#f8fafc');
    // Walking cane
    px(ctx, 6, y - 14, 2, 14, '#78350f');
    px(ctx, 5, y - 15, 4, 2, '#78350f');
    // Head + White Beard + Kasket/Takke
    px(ctx, -4, y - 31, 8, 9, '#f1c29b');
    px(ctx, -3, y - 25, 7, 3, '#e2e8f0'); // White beard
    px(ctx, -5, y - 34, 10, 3, '#cbd5e1'); // Takke / Kasket
    px(ctx, 2, y - 28, 2, 2, '#111827');
  } else {
    // Teyze long coat & pastel headscarf
    px(ctx, -5, y - 19, 10, 17, npc.shirtColor);
    px(ctx, -4 + stride * 0.6, y - 3, 3, 3, '#1f2937');
    px(ctx, 1 - stride * 0.6, y - 3, 3, 3, '#1f2937');
    // Head & Headscarf
    px(ctx, -5, y - 31, 10, 11, npc.accentColor);
    px(ctx, -2, y - 29, 6, 7, '#f1c29b');
    px(ctx, 2, y - 27, 2, 2, '#111827');
  }
}

export function drawMotorcyclePickup(
  ctx: CanvasRenderingContext2D,
  x: number,
  cameraX: number,
  time: number
) {
  const sx = Math.round(x - cameraX);
  const bob = Math.round(Math.sin(time * 5) * 4);
  const sy = GROUND_Y - 24 + bob;

  // Glowing neon-yellow halo
  ctx.fillStyle = `rgba(217, 249, 27, ${(0.22 + 0.14 * Math.sin(time * 7)).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(sx, sy, 17, 0, Math.PI * 2);
  ctx.fill();

  // Mini retro badge frame
  px(ctx, sx - 13, sy - 11, 26, 20, '#0f172a');
  px(ctx, sx - 12, sy - 10, 24, 18, '#d9f91b');
  px(ctx, sx - 10, sy - 8, 20, 14, '#18181b');

  // Mini motorcycle icon inside
  px(ctx, sx - 8, sy - 1, 5, 5, '#e2e8f0');
  px(ctx, sx + 3, sy - 1, 5, 5, '#e2e8f0');
  px(ctx, sx - 6, sy - 4, 12, 4, '#d9f91b');
  px(ctx, sx + 2, sy - 6, 4, 3, '#38bdf8');

  // Overhead label
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.fillStyle = '#d9f91b';
  ctx.textAlign = 'center';
  ctx.fillText('MOTOR 60sn!', sx, sy - 15);
}

/**
 * Draws the warm pixel-art Mosque Interior scene for PRAYER_SCENE modal,
 * featuring İcra İmamı in his Cübbe & Sarık leading the gathered youth & elderly rows!
 */
export function drawMosqueInteriorCanvas(
  canvas: HTMLCanvasElement,
  youthCount: number,
  elderlyCount: number,
  prayerId: PrayerId
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const w = canvas.width;
  const h = canvas.height;

  // Warm cream stone interior walls
  px(ctx, 0, 0, w, h, '#2c251d');
  px(ctx, 10, 8, w - 20, 74, '#ede3cf');
  // Decorative Iznik teal tile dado
  px(ctx, 10, 56, w - 20, 26, '#0d9488');
  for (let tx = 14; tx < w - 14; tx += 12) {
    px(ctx, tx, 60, 6, 6, '#14b8a6');
    px(ctx, tx + 2, 62, 2, 2, '#fef08a');
    px(ctx, tx + 4, 70, 6, 6, '#0f766e');
  }

  // Central Mihrab Niche
  const mx = Math.round(w / 2);
  px(ctx, mx - 24, 16, 48, 66, '#065f46');
  px(ctx, mx - 20, 20, 40, 62, '#047857');
  px(ctx, mx - 16, 26, 32, 56, '#064e3b');
  // Gold mihrab trim
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx - 23, 17, 46, 65);

  // Hanging glowing Kandil chandelier
  const isNight = prayerId === 'sabah' || prayerId === 'aksam' || prayerId === 'yatsi';
  px(ctx, mx - 1, 0, 2, 22, '#92400e');
  px(ctx, mx - 18, 22, 36, 3, '#d97706');
  for (const lx of [mx - 14, mx, mx + 14]) {
    px(ctx, lx - 2, 18, 4, 5, '#fef08a');
    ctx.fillStyle = isNight ? 'rgba(254, 240, 138, 0.28)' : 'rgba(254, 240, 138, 0.16)';
    ctx.beginPath();
    ctx.arc(lx, 20, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Emerald Mosque Carpet with Golden Saf Lines
  px(ctx, 0, 82, w, h - 82, '#14532d');
  px(ctx, 0, 82, w, 3, '#f59e0b');
  for (const rowY of [104, 128, 152]) {
    px(ctx, 12, rowY, w - 24, 2, 'rgba(250, 204, 21, 0.55)');
  }

  // İcra İmamı standing proudly at front in Cübbe & Sarık!
  ctx.save();
  ctx.translate(mx, 102);
  drawImamInCubbe(ctx, 0, false);
  ctx.restore();

  // Arrange gathered congregation neatly in saf rows behind the Imam!
  const totalShown = Math.min(24, youthCount + elderlyCount);
  const youthShown = Math.min(totalShown, youthCount);

  for (let i = 0; i < totalShown; i++) {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const rowCount = Math.min(8, totalShown - row * 8);
    const spacing = 26;
    const startX = mx - ((rowCount - 1) * spacing) / 2;
    const pxPos = Math.round(startX + col * spacing);
    const pyPos = 128 + row * 24;
    const isYouth = i < youthShown;

    ctx.save();
    ctx.translate(pxPos, pyPos);
    if (isYouth) {
      const colors = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c'];
      px(ctx, -4, -18, 8, 12, colors[i % colors.length]);
      px(ctx, -3, -25, 6, 7, '#f1c29b');
      px(ctx, -4, -27, 8, 3, '#1c1917');
      px(ctx, -3, -6, 6, 5, '#1e293b');
    } else {
      px(ctx, -4, -18, 8, 13, i % 2 === 0 ? '#64748b' : '#7c3aed');
      px(ctx, -3, -25, 6, 7, '#f1c29b');
      px(ctx, -4, -27, 8, 3, '#e2e8f0');
      px(ctx, -3, -5, 6, 4, '#334155');
    }
    ctx.restore();
  }

  // If zero gathered, show respectful quiet mosque message
  if (totalShown === 0) {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 8px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BİR SONRAKİ VAKİTTE CEMAATİ TOPLA!', mx, 138);
  }
}
