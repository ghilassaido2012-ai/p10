import {
  CarBodyId,
  DecalId,
  PaintLivery,
  VehicleMode,
  WheelOption,
} from '../types/game';
import { WHEEL_OPTIONS } from '../data/cars';

export interface CarRenderOptions {
  bodyId: CarBodyId;
  paint: PaintLivery;
  underglowColor: string | null;
  decal?: DecalId;
  wheelStyle?: WheelOption;
  mode: VehicleMode;
  wheelAngle: number;
  tiltRad: number;
  gravityDir: 1 | -1;
  squashX?: number;
  squashY?: number;
  boosting?: boolean;
  showHeadlight?: boolean;
}

/**
 * Draws a crisp, side-profile car centered at (0, 0) with approximate size 52x30.
 * Faces right (+X).
 */
export function drawCarSprite(
  ctx: CanvasRenderingContext2D,
  opts: CarRenderOptions
): void {
  const {
    bodyId,
    paint,
    underglowColor,
    decal = 'none',
    wheelStyle = WHEEL_OPTIONS[0],
    mode,
    wheelAngle,
    tiltRad,
    gravityDir,
    squashX = 1,
    squashY = 1,
    boosting = false,
    showHeadlight = true,
  } = opts;

  ctx.save();
  ctx.scale(1, gravityDir);
  ctx.rotate(tiltRad * gravityDir);
  ctx.scale(squashX, squashY);

  // Underglow aura
  if (underglowColor) {
    ctx.save();
    ctx.shadowColor = underglowColor;
    ctx.shadowBlur = 16;
    ctx.fillStyle = underglowColor;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 12, 24, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Headlight beam
  if (showHeadlight) {
    const beamGrad = ctx.createLinearGradient(22, 0, 130, 0);
    beamGrad.addColorStop(0, 'rgba(254, 243, 199, 0.34)');
    beamGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(24, 1);
    ctx.lineTo(130, -18);
    ctx.lineTo(130, 16);
    ctx.closePath();
    ctx.fill();
  }

  // Turbo exhaust flame
  if (boosting || mode === 'GLIDER') {
    const flicker = 0.8 + Math.random() * 0.45;
    ctx.save();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(-25, 4);
    ctx.lineTo(-25 - 18 * flicker, 6);
    ctx.lineTo(-25, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-25, 5);
    ctx.lineTo(-25 - 10 * flicker, 6.5);
    ctx.lineTo(-25, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Deployable aerodynamic wings when in GLIDER mode
  if (mode === 'GLIDER') {
    ctx.save();
    ctx.fillStyle = paint.secondary;
    ctx.strokeStyle = paint.trim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-26, -22);
    ctx.lineTo(-10, -22);
    ctx.lineTo(6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Car chassis + decal motif
  drawChassisShape(ctx, bodyId, paint, decal);

  // Wheels
  const wheelPositions =
    bodyId === 'formula'
      ? [
          { x: -17, y: 10, r: 7.2 },
          { x: 17, y: 10, r: 6.8 },
        ]
      : bodyId === 'cyber'
      ? [
          { x: -16, y: 10.5, r: 7.5 },
          { x: 16, y: 10.5, r: 7.5 },
        ]
      : [
          { x: -15.5, y: 10, r: 6.8 },
          { x: 15.5, y: 10, r: 6.8 },
        ];

  for (const w of wheelPositions) {
    drawWheel(ctx, w.x, w.y, w.r, wheelAngle, wheelStyle);
  }

  ctx.restore();
}

function drawDecalOverlay(
  ctx: CanvasRenderingContext2D,
  decal: DecalId,
  paint: PaintLivery
) {
  if (decal === 'none') return;
  ctx.save();
  if (decal === 'stripes') {
    ctx.fillStyle = paint.trim;
    ctx.fillRect(-20, 0.5, 42, 2.2);
    ctx.fillRect(-16, 3.8, 36, 1.3);
  } else if (decal === 'flames') {
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(14, 2);
    ctx.lineTo(-2, -1);
    ctx.lineTo(4, 2);
    ctx.lineTo(-14, 1);
    ctx.lineTo(-4, 4);
    ctx.lineTo(-16, 6);
    ctx.lineTo(12, 6);
    ctx.closePath();
    ctx.fill();
  } else if (decal === 'checkered') {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#0F172A';
      ctx.fillRect(-16 + i * 5, 1, 5, 3);
      ctx.fillStyle = i % 2 === 1 ? '#F8FAFC' : '#0F172A';
      ctx.fillRect(-16 + i * 5, 4, 5, 3);
    }
  } else if (decal === 'bolt') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(8, -1);
    ctx.lineTo(-2, 2.5);
    ctx.lineTo(3, 3);
    ctx.lineTo(-9, 7);
    ctx.lineTo(1, 3.5);
    ctx.lineTo(-4, 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawChassisShape(
  ctx: CanvasRenderingContext2D,
  bodyId: CarBodyId,
  paint: PaintLivery,
  decal: DecalId
) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';

  if (bodyId === 'coupe') {
    ctx.fillStyle = paint.primary;
    ctx.beginPath();
    ctx.moveTo(-25, 9);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-19, -3);
    ctx.lineTo(-10, -12);
    ctx.lineTo(6, -12);
    ctx.lineTo(17, -2);
    ctx.lineTo(26, 1);
    ctx.lineTo(26, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = paint.secondary;
    ctx.fillRect(-24, 5, 49, 4);

    if (decal === 'none') {
      ctx.fillStyle = paint.trim;
      ctx.fillRect(-18, 1, 34, 2);
    } else {
      drawDecalOverlay(ctx, decal, paint);
    }

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-14, -3);
    ctx.lineTo(-8, -10);
    ctx.lineTo(5, -10);
    ctx.lineTo(13, -3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = paint.secondary;
    ctx.beginPath();
    ctx.moveTo(-24, -2);
    ctx.lineTo(-28, -9);
    ctx.lineTo(-22, -9);
    ctx.lineTo(-20, -2);
    ctx.closePath();
    ctx.fill();
  } else if (bodyId === 'rally') {
    ctx.fillStyle = paint.primary;
    ctx.beginPath();
    ctx.moveTo(-24, 9);
    ctx.lineTo(-24, -10);
    ctx.lineTo(-21, -13);
    ctx.lineTo(4, -13);
    ctx.lineTo(14, -2);
    ctx.lineTo(25, 0);
    ctx.lineTo(25, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = paint.secondary;
    ctx.fillRect(-24, 4, 49, 5);
    drawDecalOverlay(ctx, decal, paint);

    ctx.fillStyle = paint.trim;
    ctx.fillRect(-6, -15, 7, 2.5);
    ctx.fillStyle = paint.secondary;
    ctx.fillRect(-27, -14, 7, 4);

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.lineTo(-17, -10.5);
    ctx.lineTo(2, -10.5);
    ctx.lineTo(10, -3);
    ctx.closePath();
    ctx.fill();
  } else if (bodyId === 'muscle') {
    ctx.fillStyle = paint.primary;
    ctx.beginPath();
    ctx.moveTo(-26, 9);
    ctx.lineTo(-26, -2);
    ctx.lineTo(-16, -4);
    ctx.lineTo(-9, -12);
    ctx.lineTo(7, -12);
    ctx.lineTo(14, -3);
    ctx.lineTo(27, -2);
    ctx.lineTo(27, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (decal === 'none') {
      ctx.fillStyle = paint.trim;
      ctx.fillRect(-25, 1, 51, 3);
    } else {
      drawDecalOverlay(ctx, decal, paint);
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(16, -6, 6, 4);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(21, -5.5, 2, 3);

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-13, -3.5);
    ctx.lineTo(-7, -10);
    ctx.lineTo(5, -10);
    ctx.lineTo(11, -3.5);
    ctx.closePath();
    ctx.fill();
  } else if (bodyId === 'cyber') {
    ctx.fillStyle = paint.primary;
    ctx.beginPath();
    ctx.moveTo(-26, 9);
    ctx.lineTo(-26, -3);
    ctx.lineTo(-2, -14);
    ctx.lineTo(26, -2);
    ctx.lineTo(26, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = paint.secondary;
    ctx.fillRect(-25, 4, 50, 5);
    drawDecalOverlay(ctx, decal, paint);

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-2, -11.5);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = paint.trim;
    ctx.fillRect(22, -2, 4, 3);
  } else if (bodyId === 'formula') {
    ctx.fillStyle = paint.primary;
    ctx.beginPath();
    ctx.moveTo(-24, 8);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-10, -2);
    ctx.lineTo(-4, -9);
    ctx.lineTo(5, -9);
    ctx.lineTo(11, -1);
    ctx.lineTo(27, 3);
    ctx.lineTo(27, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawDecalOverlay(ctx, decal, paint);

    ctx.fillStyle = paint.secondary;
    ctx.fillRect(-28, -11, 8, 9);
    ctx.fillStyle = paint.trim;
    ctx.fillRect(-28, -11, 9, 2.5);
    ctx.fillStyle = paint.secondary;
    ctx.fillRect(22, 4, 7, 4);

    ctx.fillStyle = paint.trim;
    ctx.beginPath();
    ctx.arc(0, -6.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(1, -8, 3.5, 2.5);
  } else {
    ctx.fillStyle = paint.primary;
    ctx.beginPath();
    ctx.moveTo(-26, 9);
    ctx.lineTo(-27, 1);
    ctx.lineTo(-14, -3);
    ctx.lineTo(-5, -11.5);
    ctx.lineTo(8, -11.5);
    ctx.lineTo(21, -1);
    ctx.lineTo(28, 3);
    ctx.lineTo(27, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = paint.secondary;
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.lineTo(-30, -10);
    ctx.lineTo(-21, -10);
    ctx.lineTo(-20, -2);
    ctx.closePath();
    ctx.fill();

    if (decal === 'none') {
      ctx.fillStyle = paint.trim;
      ctx.beginPath();
      ctx.moveTo(-12, 3);
      ctx.lineTo(18, 3);
      ctx.lineTo(24, 6);
      ctx.lineTo(-16, 6);
      ctx.closePath();
      ctx.fill();
    } else {
      drawDecalOverlay(ctx, decal, paint);
    }

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.lineTo(-4, -9.5);
    ctx.lineTo(7, -9.5);
    ctx.lineTo(16, -2.5);
    ctx.closePath();
    ctx.fill();
  }

  // Headlight lens
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(23.5, 0, 3, 3.2);

  // Taillight lens
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-26, 0, 2.5, 3.2);
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  wheelStyle: WheelOption
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = '#090D16';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = wheelStyle.rimColor;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.2;

  if (wheelStyle.spokeStyle === 'solid') {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const count = wheelStyle.spokeStyle === 'star' ? 5 : wheelStyle.spokeStyle === 'split' ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI) / count;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52);
      ctx.lineTo(-Math.cos(a) * r * 0.52, -Math.sin(a) * r * 0.52);
      ctx.stroke();
    }
  }

  ctx.restore();
}
