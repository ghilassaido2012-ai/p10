import { LevelTheme, Obstacle } from '../types/game';

export const GRID_SIZE = 48;
export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;
export const GROUND_Y = 600;
export const CEILING_Y = 120; // 10 grid units (480px) above ground

/** Converts grid row `gy` (0 = sitting on ground) to top-left canvas Y of that cell */
export function gyToCanvasY(gy: number, h = 1): number {
  return GROUND_Y - (gy + h) * GRID_SIZE;
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  screenX: number,
  timeSec: number,
  theme: LevelTheme
): void {
  const w = (obs.w ?? 1) * GRID_SIZE;
  const h = (obs.h ?? 1) * GRID_SIZE;
  const x = screenX;
  const y = gyToCanvasY(obs.gy, obs.h ?? 1);

  switch (obs.type) {
    case 'BLOCK': {
      // Asphalt road block with crisp bevel & glowing top stripe
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x, y, w, h);

      // Subtle inner grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);

      // Road surface stripe on top
      ctx.fillStyle = theme.accent;
      ctx.fillRect(x, y, w, 4);

      // Inner structural detail
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(x + 8, y + 10, w - 16, h - 18);
      break;
    }

    case 'SPIKE': {
      // Hazard road spike / steel cone
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#F87171');
      grad.addColorStop(0.55, '#DC2626');
      grad.addColorStop(1, '#7F1D1D');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + h);
      ctx.lineTo(x + w / 2, y + 4);
      ctx.lineTo(x + w - 4, y + h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#FECACA';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Base plate
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 2, y + h - 5, w - 4, 5);
      break;
    }

    case 'SPIKE_DOWN': {
      // Inverted ceiling spike
      const grad = ctx.createLinearGradient(x, y + h, x, y);
      grad.addColorStop(0, '#F87171');
      grad.addColorStop(0.55, '#DC2626');
      grad.addColorStop(1, '#7F1D1D');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + w / 2, y + h - 4);
      ctx.lineTo(x + w - 4, y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#FECACA';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 2, y, w - 4, 5);
      break;
    }

    case 'SAW': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const radius = w * 0.44;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * 6);

      // Saw teeth
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 1.5;
      const teeth = 10;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth;
        const r = i % 2 === 0 ? radius : radius * 0.72;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hub
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'PAD_JUMP': {
      // Yellow/Amber Nitro Ramp Pad on ground/block
      const padH = 14;
      const pulse = 0.75 + Math.sin(timeSec * 8) * 0.25;
      ctx.save();
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 12 * pulse;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(x + 4, y + h);
      ctx.lineTo(x + 10, y + h - padH);
      ctx.lineTo(x + w - 10, y + h - padH);
      ctx.lineTo(x + w - 4, y + h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(x + 12, y + h - padH + 2, w - 24, 3);
      ctx.restore();
      break;
    }

    case 'PAD_GRAVITY': {
      // Cyan Gravity Flip Pad
      const padH = 14;
      const pulse = 0.75 + Math.sin(timeSec * 8) * 0.25;
      ctx.save();
      ctx.shadowColor = '#22D3EE';
      ctx.shadowBlur = 12 * pulse;
      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.moveTo(x + 4, y + h);
      ctx.lineTo(x + 10, y + h - padH);
      ctx.lineTo(x + w - 10, y + h - padH);
      ctx.lineTo(x + w - 4, y + h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#CFFAFE';
      ctx.fillRect(x + 12, y + h - padH + 2, w - 24, 3);
      ctx.restore();
      break;
    }

    case 'RING_JUMP': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = 17 + Math.sin(timeSec * 6) * 2;
      ctx.save();
      ctx.shadowColor = '#FBBF24';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'PORTAL_GLIDER':
      drawPortal(ctx, x, y, w, '#38BDF8', 'PLANEUR', timeSec);
      break;
    case 'PORTAL_CAR':
      drawPortal(ctx, x, y, w, '#10B981', 'VOITURE', timeSec);
      break;
    case 'PORTAL_GRAVITY_FLIP':
      drawPortal(ctx, x, y, w, '#F59E0B', 'GRAVITÉ -', timeSec);
      break;
    case 'PORTAL_GRAVITY_NORMAL':
      drawPortal(ctx, x, y, w, '#22D3EE', 'GRAVITÉ +', timeSec);
      break;
    case 'PORTAL_SPEED_2X':
      drawPortal(ctx, x, y, w, '#F97316', '2X', timeSec);
      break;
    case 'PORTAL_SPEED_1X':
      drawPortal(ctx, x, y, w, '#94A3B8', '1X', timeSec);
      break;
  }
}

function drawPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string,
  label: string,
  timeSec: number
) {
  const portalH = GRID_SIZE * 2.4;
  const cy = y + GRID_SIZE * 0.5;
  const topY = cy - portalH / 2;

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;

  // Outer energy oval
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, cy, 14, portalH / 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner core
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22 + Math.sin(timeSec * 8) * 0.08;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, cy, 10, portalH / 2 - 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(label, x + w / 2, topY - 6);
  ctx.restore();
}
