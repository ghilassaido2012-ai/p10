import React, { useEffect, useRef } from 'react';
import {
  CarBodyId,
  DecalId,
  PaintLivery,
  VehicleMode,
  WheelOption,
} from '../types/game';
import { WHEEL_OPTIONS } from '../data/cars';
import { drawCarSprite } from '../rendering/carRenderer';

interface CarPreviewCanvasProps {
  bodyId: CarBodyId;
  paint: PaintLivery;
  underglowColor: string | null;
  decal?: DecalId;
  wheelStyle?: WheelOption;
  mode?: VehicleMode;
  width?: number;
  height?: number;
  className?: string;
}

export const CarPreviewCanvas: React.FC<CarPreviewCanvasProps> = ({
  bodyId,
  paint,
  underglowColor,
  decal = 'none',
  wheelStyle = WHEEL_OPTIONS[0],
  mode = 'CAR',
  width = 360,
  height = 160,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let wheelAngle = 0;
    let roadOffset = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      wheelAngle += dt * 11;
      roadOffset = (roadOffset + dt * 180) % 64;

      ctx.clearRect(0, 0, width, height);

      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#0F172A');
      bg.addColorStop(1, '#090D16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const roadY = height * 0.72;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, roadY, width, height - roadY);
      ctx.fillStyle = paint.primary;
      ctx.fillRect(0, roadY, width, 2);

      ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
      for (let rx = -roadOffset; rx < width; rx += 64) {
        ctx.fillRect(rx, roadY + 14, 32, 3);
      }

      ctx.save();
      const hoverY = mode === 'GLIDER' ? Math.sin(now / 320) * 6 - 16 : 0;
      ctx.translate(width * 0.48, roadY - 17 + hoverY);
      ctx.scale(2.15, 2.15);
      drawCarSprite(ctx, {
        bodyId,
        paint,
        underglowColor,
        decal,
        wheelStyle,
        mode,
        wheelAngle,
        tiltRad: mode === 'GLIDER' ? -0.08 : 0,
        gravityDir: 1,
        boosting: mode === 'GLIDER',
        showHeadlight: true,
      });
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [bodyId, decal, height, mode, paint, underglowColor, wheelStyle, width]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block rounded-lg border border-slate-800 ${className}`}
    />
  );
};
