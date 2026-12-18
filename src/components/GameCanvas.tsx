import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Flag,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowLeft,
  Wrench,
  Trophy,
  Sparkles,
} from 'lucide-react';
import {
  CarModel,
  CheckpointState,
  DecalId,
  LevelDefinition,
  PaintLivery,
  PlayState,
  UnderglowOption,
  VehicleMode,
  WheelOption,
} from '../types/game';
import {
  CEILING_Y,
  GRID_SIZE,
  GROUND_Y,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  drawObstacle,
  gyToCanvasY,
} from '../rendering/obstacleRenderer';
import { drawCarSprite } from '../rendering/carRenderer';
import { soundEngine } from '../audio/soundEngine';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface GameCanvasProps {
  level: LevelDefinition;
  car: CarModel;
  paint: PaintLivery;
  underglow: UnderglowOption;
  decal: DecalId;
  wheelStyle: WheelOption;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onProgressUpdate: (
    levelId: string,
    percent: number,
    completed: boolean,
    practiceMode: boolean,
    isAttemptEnd: boolean,
    flawlessRun: boolean
  ) => number;
  isEditorTest?: boolean;
  onBackToEditor?: () => void;
}

const CAR_W = 42;
const CAR_H = 26;
const PLAYER_SCREEN_X = 280;
const BASE_VX = 415;
const GRAVITY = 2800;
const JUMP_VY = -835;
const PAD_JUMP_VY = -1140;
const RING_JUMP_VY = -795;

export const GameCanvas: React.FC<GameCanvasProps> = ({
  level,
  car,
  paint,
  underglow,
  decal,
  wheelStyle,
  muted,
  onToggleMute,
  onExit,
  onProgressUpdate,
  isEditorTest = false,
  onBackToEditor,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [playState, setPlayState] = useState<PlayState>('RUNNING');
  const [practiceMode, setPracticeMode] = useState<boolean>(false);
  const [attempt, setAttempt] = useState<number>(1);
  const [percent, setPercent] = useState<number>(0);
  const [bestRunPercent, setBestRunPercent] = useState<number>(0);
  const [earnedPoints, setEarnedPoints] = useState<number>(0);
  const [checkpointCount, setCheckpointCount] = useState<number>(0);

  const attemptRef = useRef<number>(1);
  useEffect(() => {
    attemptRef.current = attempt;
  }, [attempt]);

  const simRef = useRef({
    x: 0,
    y: GROUND_Y - CAR_H / 2,
    vy: 0,
    mode: 'CAR' as VehicleMode,
    gravityDir: 1 as 1 | -1,
    speedMult: level.baseSpeed,
    onGround: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    wheelAngle: 0,
    tiltRad: 0,
    squashX: 1,
    squashY: 1,
    inputHeld: false,
    jumpJustPressed: false,
    triggeredIds: new Set<string>(),
    particles: [] as Particle[],
    checkpoints: [] as CheckpointState[],
    lastAutoCpGrid: 0,
    crashTimer: 0,
    timeSec: 0,
    playState: 'RUNNING' as PlayState,
    practiceMode: false,
  });

  useEffect(() => {
    simRef.current.playState = playState;
  }, [playState]);

  useEffect(() => {
    simRef.current.practiceMode = practiceMode;
  }, [practiceMode]);

  const spawnParticles = useCallback(
    (x: number, y: number, count: number, color: string, speed = 220) => {
      const arr = simRef.current.particles;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = speed * (0.35 + Math.random() * 0.75);
        arr.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 40,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          size: 2.5 + Math.random() * 4,
          color,
        });
      }
    },
    []
  );

  const resetToStart = useCallback(
    (fromCheckpoint: boolean) => {
      const s = simRef.current;
      const cps = s.checkpoints;
      if (fromCheckpoint && s.practiceMode && cps.length > 0) {
        const cp = cps[cps.length - 1];
        s.x = cp.x;
        s.y = cp.y;
        s.vy = cp.vy;
        s.mode = cp.mode;
        s.gravityDir = cp.gravityDir;
        s.speedMult = cp.speedMult;
      } else {
        s.x = 0;
        s.y = GROUND_Y - CAR_H / 2;
        s.vy = 0;
        s.mode = 'CAR';
        s.gravityDir = 1;
        s.speedMult = level.baseSpeed;
        s.checkpoints = [];
        s.lastAutoCpGrid = 0;
        setCheckpointCount(0);
      }
      s.onGround = false;
      s.coyoteTimer = 0;
      s.jumpBufferTimer = 0;
      s.tiltRad = 0;
      s.squashX = 1;
      s.squashY = 1;
      s.triggeredIds.clear();
      s.crashTimer = 0;
      s.playState = 'RUNNING';
      setPlayState('RUNNING');
      soundEngine.startMusic(level.bpm);
    },
    [level.baseSpeed, level.bpm]
  );

  const dropCheckpoint = useCallback(() => {
    const s = simRef.current;
    if (!s.practiceMode || s.playState !== 'RUNNING') return;
    s.checkpoints.push({
      x: s.x,
      y: s.y,
      vy: 0,
      mode: s.mode,
      gravityDir: s.gravityDir,
      speedMult: s.speedMult,
    });
    setCheckpointCount(s.checkpoints.length);
    soundEngine.playCheckpoint();
    spawnParticles(s.x, s.y, 12, '#10B981', 180);
  }, [spawnParticles]);

  const handleRestartFull = useCallback(() => {
    setAttempt((a) => a + 1);
    setEarnedPoints(0);
    resetToStart(false);
  }, [resetToStart]);

  const togglePractice = useCallback(() => {
    setPracticeMode((prev) => {
      const next = !prev;
      if (!next) {
        simRef.current.checkpoints = [];
        simRef.current.lastAutoCpGrid = 0;
        setCheckpointCount(0);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    soundEngine.startMusic(level.bpm);
    return () => {
      soundEngine.stopMusic();
    };
  }, [level.bpm, level.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (simRef.current.playState === 'CRASHED') {
          setAttempt((a) => a + 1);
          resetToStart(simRef.current.practiceMode);
          return;
        }
        if (simRef.current.playState === 'RUNNING') {
          simRef.current.inputHeld = true;
          simRef.current.jumpJustPressed = true;
          simRef.current.jumpBufferTimer = 0.095;
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPlayState((cur) => {
          if (cur === 'RUNNING') {
            soundEngine.stopMusic();
            return 'PAUSED';
          }
          if (cur === 'PAUSED') {
            soundEngine.startMusic(level.bpm);
            return 'RUNNING';
          }
          return cur;
        });
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        handleRestartFull();
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        dropCheckpoint();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        simRef.current.inputHeld = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [dropCheckpoint, handleRestartFull, level.bpm, resetToStart]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    const FIXED_DT = 1 / 120;
    const finishX = level.lengthGrid * GRID_SIZE;

    const triggerCrash = () => {
      const s = simRef.current;
      if (s.playState !== 'RUNNING') return;
      s.playState = 'CRASHED';
      s.crashTimer = 0.48;
      s.inputHeld = false;
      soundEngine.stopMusic();
      soundEngine.playCrash();
      spawnParticles(s.x, s.y, 28, paint.primary, 360);
      spawnParticles(s.x, s.y, 14, '#F59E0B', 280);

      const pct = Math.min(99, Math.max(0, Math.floor((s.x / finishX) * 100)));
      setPercent(pct);
      setBestRunPercent((b) => Math.max(b, pct));
      const pts = onProgressUpdate(level.id, pct, false, s.practiceMode, true, false);
      if (pts > 0) setEarnedPoints((prev) => prev + pts);

      if (s.practiceMode && s.checkpoints.length > 0) {
        setTimeout(() => {
          if (simRef.current.playState === 'CRASHED') {
            setAttempt((a) => a + 1);
            resetToStart(true);
          }
        }, 420);
      } else {
        setPlayState('CRASHED');
      }
    };

    const stepPhysics = (dt: number) => {
      const s = simRef.current;
      s.timeSec += dt;

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 600 * dt;
        p.life -= dt;
        if (p.life <= 0) s.particles.splice(i, 1);
      }

      if (s.playState !== 'RUNNING') {
        if (s.crashTimer > 0) s.crashTimer = Math.max(0, s.crashTimer - dt);
        return;
      }

      const vx = BASE_VX * s.speedMult;
      s.x += vx * dt;
      s.wheelAngle += (vx * dt) / 6.8;

      s.squashX += (1 - s.squashX) * Math.min(1, dt * 16);
      s.squashY += (1 - s.squashY) * Math.min(1, dt * 16);

      if (s.coyoteTimer > 0) s.coyoteTimer = Math.max(0, s.coyoteTimer - dt);
      if (s.jumpBufferTimer > 0) s.jumpBufferTimer = Math.max(0, s.jumpBufferTimer - dt);

      if (s.onGround && Math.random() < 0.25) {
        s.particles.push({
          x: s.x - 22,
          y: s.y + (CAR_H / 2 - 2) * s.gravityDir,
          vx: -60 - Math.random() * 60,
          vy: -20 * s.gravityDir,
          life: 0.22,
          maxLife: 0.22,
          size: 3,
          color: underglow.color ?? 'rgba(148, 163, 184, 0.5)',
        });
      }

      if (s.x >= finishX) {
        s.playState = 'VICTORY';
        setPercent(100);
        setBestRunPercent(100);
        soundEngine.stopMusic();
        soundEngine.playVictory();
        const isFlawless = !s.practiceMode && attemptRef.current === 1;
        const pts = onProgressUpdate(
          level.id,
          100,
          true,
          s.practiceMode,
          true,
          isFlawless
        );
        setEarnedPoints((prev) => prev + pts);
        setPlayState('VICTORY');
        return;
      }

      if (s.practiceMode && s.onGround) {
        const curGrid = Math.floor(s.x / GRID_SIZE);
        if (curGrid - s.lastAutoCpGrid >= 20) {
          s.lastAutoCpGrid = curGrid;
          s.checkpoints.push({
            x: s.x,
            y: s.y,
            vy: 0,
            mode: s.mode,
            gravityDir: s.gravityDir,
            speedMult: s.speedMult,
          });
          setCheckpointCount(s.checkpoints.length);
        }
      }

      const prevY = s.y;
      if (s.mode === 'CAR') {
        const wantsJump = s.inputHeld || s.jumpBufferTimer > 0;
        const canCoyoteJump = s.onGround || s.coyoteTimer > 0;
        if (wantsJump && canCoyoteJump) {
          s.vy = JUMP_VY * s.gravityDir * car.jumpMultiplier;
          s.onGround = false;
          s.coyoteTimer = 0;
          s.jumpBufferTimer = 0;
          s.squashX = 0.88;
          s.squashY = 1.16;
          soundEngine.playJump();
          spawnParticles(
            s.x - 14,
            s.y + (CAR_H / 2) * s.gravityDir,
            7,
            '#F59E0B',
            130
          );
        }
        s.vy += GRAVITY * s.gravityDir * dt;
        s.vy = Math.max(-1300, Math.min(1300, s.vy));
        s.y += s.vy * dt;
      } else {
        // Smoother, easier Glider control
        if (s.inputHeld) {
          s.vy += -1850 * s.gravityDir * car.gliderControl * dt;
        } else {
          s.vy += 1350 * s.gravityDir * dt;
        }
        s.vy = Math.max(-440, Math.min(440, s.vy));
        s.y += s.vy * dt;
      }

      let groundedThisStep = false;

      if (s.y + CAR_H / 2 >= GROUND_Y) {
        s.y = GROUND_Y - CAR_H / 2;
        if (s.vy > 0) {
          if (!s.onGround && s.vy > 220) {
            s.squashX = 1.15;
            s.squashY = 0.85;
          }
          s.vy = 0;
        }
        if (s.gravityDir === 1 || s.mode === 'GLIDER') {
          groundedThisStep = true;
        }
      }
      if (s.y - CAR_H / 2 <= CEILING_Y) {
        s.y = CEILING_Y + CAR_H / 2;
        if (s.vy < 0) {
          if (!s.onGround && s.vy < -220) {
            s.squashX = 1.15;
            s.squashY = 0.85;
          }
          s.vy = 0;
        }
        if (s.gravityDir === -1 || s.mode === 'GLIDER') {
          groundedThisStep = true;
        }
      }

      const carLeft = s.x - CAR_W / 2;
      const carRight = s.x + CAR_W / 2;
      const carTop = s.y - CAR_H / 2;
      const carBottom = s.y + CAR_H / 2;
      const prevTop = prevY - CAR_H / 2;
      const prevBottom = prevY + CAR_H / 2;

      const minGx = Math.floor((carLeft - GRID_SIZE * 2) / GRID_SIZE);
      const maxGx = Math.ceil((carRight + GRID_SIZE * 2) / GRID_SIZE);

      for (const obs of level.obstacles) {
        if (obs.gx + (obs.w ?? 1) < minGx || obs.gx > maxGx) continue;

        const ox = obs.gx * GRID_SIZE;
        const oy = gyToCanvasY(obs.gy, obs.h ?? 1);
        const ow = (obs.w ?? 1) * GRID_SIZE;
        const oh = (obs.h ?? 1) * GRID_SIZE;

        if (obs.type === 'BLOCK') {
          if (carRight > ox + 5 && carLeft < ox + ow - 5) {
            if (prevBottom <= oy + 16 && carBottom >= oy && s.vy >= -50) {
              s.y = oy - CAR_H / 2;
              if (!s.onGround && s.vy > 200) {
                s.squashX = 1.14;
                s.squashY = 0.86;
              }
              s.vy = 0;
              if (s.gravityDir === 1 || s.mode === 'GLIDER') {
                groundedThisStep = true;
              }
              continue;
            }
            if (prevTop >= oy + oh - 16 && carTop <= oy + oh && s.vy <= 50) {
              s.y = oy + oh + CAR_H / 2;
              if (!s.onGround && s.vy < -200) {
                s.squashX = 1.14;
                s.squashY = 0.86;
              }
              s.vy = 0;
              if (s.gravityDir === -1 || s.mode === 'GLIDER') {
                groundedThisStep = true;
              }
              continue;
            }
            if (carBottom > oy + 10 && carTop < oy + oh - 10) {
              triggerCrash();
              return;
            }
          }
        } else if (obs.type === 'SPIKE') {
          // Fair, slightly forgiving spike hitbox
          const hx1 = ox + 15;
          const hx2 = ox + ow - 15;
          const hy1 = oy + 16;
          const hy2 = oy + oh;
          if (carRight > hx1 && carLeft < hx2 && carBottom > hy1 && carTop < hy2) {
            triggerCrash();
            return;
          }
        } else if (obs.type === 'SPIKE_DOWN') {
          const hx1 = ox + 15;
          const hx2 = ox + ow - 15;
          const hy1 = oy;
          const hy2 = oy + oh - 16;
          if (carRight > hx1 && carLeft < hx2 && carBottom > hy1 && carTop < hy2) {
            triggerCrash();
            return;
          }
        } else if (obs.type === 'SAW') {
          const cx = ox + ow / 2;
          const cy = oy + oh / 2;
          const dx = s.x - cx;
          const dy = s.y - cy;
          const hitR = ow * 0.31 + 10;
          if (dx * dx + dy * dy < hitR * hitR) {
            triggerCrash();
            return;
          }
        } else if (obs.type === 'PAD_JUMP') {
          if (
            !s.triggeredIds.has(obs.id) &&
            carRight > ox + 2 &&
            carLeft < ox + ow - 2 &&
            carBottom > oy + oh - 20 &&
            carTop < oy + oh
          ) {
            s.triggeredIds.add(obs.id);
            s.vy = PAD_JUMP_VY * s.gravityDir * car.jumpMultiplier;
            s.onGround = false;
            s.coyoteTimer = 0;
            groundedThisStep = false;
            s.squashX = 0.85;
            s.squashY = 1.2;
            soundEngine.playPad();
            spawnParticles(ox + ow / 2, oy + oh - 8, 14, '#F59E0B', 220);
          }
        } else if (obs.type === 'PAD_GRAVITY') {
          if (
            !s.triggeredIds.has(obs.id) &&
            carRight > ox + 2 &&
            carLeft < ox + ow - 2 &&
            carBottom > oy + oh - 20 &&
            carTop < oy + oh
          ) {
            s.triggeredIds.add(obs.id);
            s.gravityDir = s.gravityDir === 1 ? -1 : 1;
            s.vy = 320 * s.gravityDir;
            s.onGround = false;
            s.coyoteTimer = 0;
            groundedThisStep = false;
            soundEngine.playPortal();
            spawnParticles(ox + ow / 2, oy + oh - 8, 14, '#22D3EE', 220);
          }
        } else if (obs.type === 'RING_JUMP') {
          const cx = ox + ow / 2;
          const cy = oy + oh / 2;
          const dx = s.x - cx;
          const dy = s.y - cy;
          const overlap = dx * dx + dy * dy < 44 * 44;
          if (
            overlap &&
            !s.triggeredIds.has(obs.id) &&
            (s.jumpJustPressed || s.inputHeld)
          ) {
            s.triggeredIds.add(obs.id);
            s.vy = RING_JUMP_VY * s.gravityDir * car.jumpMultiplier;
            s.onGround = false;
            s.coyoteTimer = 0;
            s.jumpBufferTimer = 0;
            groundedThisStep = false;
            s.squashX = 0.86;
            s.squashY = 1.18;
            soundEngine.playRing();
            spawnParticles(cx, cy, 14, '#FBBF24', 240);
          }
        } else if (
          obs.type === 'PORTAL_GLIDER' ||
          obs.type === 'PORTAL_CAR' ||
          obs.type === 'PORTAL_GRAVITY_FLIP' ||
          obs.type === 'PORTAL_GRAVITY_NORMAL' ||
          obs.type === 'PORTAL_SPEED_1X' ||
          obs.type === 'PORTAL_SPEED_2X'
        ) {
          const portalTop = oy - GRID_SIZE * 0.8;
          const portalBottom = oy + GRID_SIZE * 1.8;
          if (
            !s.triggeredIds.has(obs.id) &&
            carRight > ox &&
            carLeft < ox + ow &&
            carBottom > portalTop &&
            carTop < portalBottom
          ) {
            s.triggeredIds.add(obs.id);
            soundEngine.playPortal();
            spawnParticles(ox + ow / 2, s.y, 16, '#38BDF8', 220);

            if (obs.type === 'PORTAL_GLIDER') s.mode = 'GLIDER';
            if (obs.type === 'PORTAL_CAR') s.mode = 'CAR';
            if (obs.type === 'PORTAL_GRAVITY_FLIP') {
              s.gravityDir = -1;
              s.vy = Math.min(s.vy, -180);
            }
            if (obs.type === 'PORTAL_GRAVITY_NORMAL') {
              s.gravityDir = 1;
              s.vy = Math.max(s.vy, 180);
            }
            if (obs.type === 'PORTAL_SPEED_2X') s.speedMult = level.baseSpeed * 1.26;
            if (obs.type === 'PORTAL_SPEED_1X') s.speedMult = level.baseSpeed;
          }
        }
      }

      if (s.onGround && !groundedThisStep && s.vy * s.gravityDir >= 0) {
        s.coyoteTimer = 0.075; // 75ms coyote time when driving off a platform edge
      }
      s.onGround = groundedThisStep;
      s.jumpJustPressed = false;

      if (s.mode === 'GLIDER') {
        const targetTilt = (s.vy / 440) * 0.38 * s.gravityDir;
        s.tiltRad += (targetTilt - s.tiltRad) * Math.min(1, dt * 14);
      } else if (s.onGround) {
        s.tiltRad += (0 - s.tiltRad) * Math.min(1, dt * 20);
      } else {
        const targetTilt = Math.max(-0.38, Math.min(0.32, (s.vy / 900) * 0.35 * s.gravityDir));
        s.tiltRad += (targetTilt - s.tiltRad) * Math.min(1, dt * 12);
      }
    };

    const render = () => {
      const s = simRef.current;
      const beat = soundEngine.getBeatEnergy();
      const camX = s.x - PLAYER_SCREEN_X;

      const skyGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
      skyGrad.addColorStop(0, level.theme.skyTop);
      skyGrad.addColorStop(1, level.theme.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      const parallax1 = (camX * 0.18) % 240;
      for (let i = -1; i < 7; i++) {
        const bx = i * 240 - parallax1;
        const bh = 90 + ((i * 73) % 110);
        ctx.fillRect(bx, GROUND_Y - bh, 110, bh);
        ctx.fillRect(bx + 125, GROUND_Y - bh * 0.7, 90, bh * 0.7);
      }
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = level.theme.gridColor;
      ctx.lineWidth = 1 + beat * 0.8;
      const gridOffset = ((camX % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
      for (let gx = -gridOffset; gx < VIRTUAL_WIDTH; gx += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(gx, CEILING_Y);
        ctx.lineTo(gx, GROUND_Y);
        ctx.stroke();
      }
      for (let gy = CEILING_Y; gy <= GROUND_Y; gy += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(VIRTUAL_WIDTH, gy);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = level.theme.groundColor;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, CEILING_Y);
      ctx.fillStyle = level.theme.groundLine;
      ctx.fillRect(0, CEILING_Y - 3, VIRTUAL_WIDTH, 3);

      ctx.fillStyle = level.theme.groundColor;
      ctx.fillRect(0, GROUND_Y, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - GROUND_Y);
      ctx.fillStyle = level.theme.groundLine;
      ctx.fillRect(0, GROUND_Y, VIRTUAL_WIDTH, 4);

      const dashOffset = ((camX % 96) + 96) % 96;
      ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
      for (let dx = -dashOffset; dx < VIRTUAL_WIDTH; dx += 96) {
        ctx.fillRect(dx, GROUND_Y + 34, 48, 5);
      }

      const finishScreenX = finishX - camX;
      if (finishScreenX > -60 && finishScreenX < VIRTUAL_WIDTH + 60) {
        const checkerSize = 16;
        for (let row = 0; row < (GROUND_Y - CEILING_Y) / checkerSize; row++) {
          for (let col = 0; col < 2; col++) {
            ctx.fillStyle = (row + col) % 2 === 0 ? '#F8FAFC' : '#0F172A';
            ctx.fillRect(
              finishScreenX + col * checkerSize,
              CEILING_Y + row * checkerSize,
              checkerSize,
              checkerSize
            );
          }
        }
      }

      for (const cp of s.checkpoints) {
        const cpx = cp.x - camX;
        if (cpx < -40 || cpx > VIRTUAL_WIDTH + 40) continue;
        ctx.save();
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cpx, cp.y + 14);
        ctx.lineTo(cpx, cp.y - 34);
        ctx.stroke();
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.moveTo(cpx, cp.y - 34);
        ctx.lineTo(cpx + 20, cp.y - 26);
        ctx.lineTo(cpx, cp.y - 18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      for (const obs of level.obstacles) {
        const screenX = obs.gx * GRID_SIZE - camX;
        const w = (obs.w ?? 1) * GRID_SIZE;
        if (screenX + w < -80 || screenX > VIRTUAL_WIDTH + 80) continue;
        drawObstacle(ctx, obs, screenX, s.timeSec, level.theme);
      }

      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - camX - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }

      if (s.playState !== 'CRASHED') {
        ctx.save();
        ctx.translate(PLAYER_SCREEN_X, s.y);
        drawCarSprite(ctx, {
          bodyId: car.id,
          paint,
          underglowColor: underglow.color,
          decal,
          wheelStyle,
          mode: s.mode,
          wheelAngle: s.wheelAngle,
          tiltRad: s.tiltRad,
          gravityDir: s.gravityDir,
          squashX: s.squashX,
          squashY: s.squashY,
          boosting: s.speedMult > level.baseSpeed || s.mode === 'GLIDER',
          showHeadlight: true,
        });
        ctx.restore();
      }
    };

    let uiSyncCounter = 0;
    const loop = (now: number) => {
      const frameDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      accumulator += frameDt;

      while (accumulator >= FIXED_DT) {
        stepPhysics(FIXED_DT);
        accumulator -= FIXED_DT;
      }

      render();

      uiSyncCounter++;
      if (uiSyncCounter % 6 === 0 && simRef.current.playState === 'RUNNING') {
        const pct = Math.min(
          99,
          Math.max(0, Math.floor((simRef.current.x / finishX) * 100))
        );
        setPercent(pct);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    car,
    decal,
    level,
    onProgressUpdate,
    paint,
    resetToStart,
    spawnParticles,
    underglow.color,
    wheelStyle,
  ]);

  const handlePointerDown = () => {
    if (simRef.current.playState === 'CRASHED') {
      setAttempt((a) => a + 1);
      resetToStart(simRef.current.practiceMode);
      return;
    }
    if (simRef.current.playState === 'RUNNING') {
      simRef.current.inputHeld = true;
      simRef.current.jumpJustPressed = true;
      simRef.current.jumpBufferTimer = 0.095;
    }
  };

  const handlePointerUp = () => {
    simRef.current.inputHeld = false;
  };

  const togglePause = () => {
    if (playState === 'RUNNING') {
      soundEngine.stopMusic();
      setPlayState('PAUSED');
    } else if (playState === 'PAUSED') {
      soundEngine.startMusic(level.bpm);
      setPlayState('RUNNING');
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full min-h-[calc(100vh-72px)] bg-[#070A10] px-4 py-4 select-none">
      <div className="w-full max-w-[1280px] flex flex-wrap items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundEngine.stopMusic();
              onExit();
            }}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>

          {isEditorTest && onBackToEditor && (
            <button
              onClick={() => {
                soundEngine.stopMusic();
                onBackToEditor();
              }}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
              <span>Éditeur</span>
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2 text-sm text-slate-400">
            <span className="font-semibold text-slate-100">{level.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Essai {attempt}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-1 max-w-md min-w-[180px]">
          <div className="relative flex-1 h-2.5 bg-slate-900 border border-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-[width] duration-75"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="font-mono-tabular text-sm font-bold text-slate-100 w-12 text-right">
            {percent}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={togglePractice}
            title="Mode Entraînement avec drapeaux de sauvegarde (Touche C)"
            className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              practiceMode
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Flag className="w-4 h-4" />
            <span>{practiceMode ? 'Entraînement' : 'Normal'}</span>
          </button>

          {practiceMode && (
            <button
              onClick={dropCheckpoint}
              title="Poser un drapeau (Touche C)"
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>+ Drapeau ({checkpointCount})</span>
            </button>
          )}

          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
            className="p-2 text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={togglePause}
            aria-label="Pause"
            className="p-2 text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            {playState === 'PAUSED' ? (
              <Play className="w-4 h-4" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      <div className="relative w-full max-w-[1280px] aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={VIRTUAL_WIDTH}
          height={VIRTUAL_HEIGHT}
          onMouseDown={handlePointerDown}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchStart={(e) => {
            e.preventDefault();
            handlePointerDown();
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            handlePointerUp();
          }}
          className="w-full h-full block cursor-pointer touch-none"
        />

        {playState === 'CRASHED' && (!practiceMode || checkpointCount === 0) && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-xl p-6 text-center shadow-2xl">
              <p className="text-xs font-medium uppercase tracking-wider text-rose-400 mb-1">
                Accident · {percent}% parcouru
              </p>
              <h3 className="font-display text-3xl font-bold text-white mb-2">
                Hors-piste !
              </h3>
              <p className="text-sm text-slate-400 mb-5">
                Meilleur score sur cette session : <span className="font-mono-tabular text-slate-200">{bestRunPercent}%</span>
                {earnedPoints > 0 && (
                  <span className="block mt-1 text-amber-400 font-medium">
                    +{earnedPoints} Points Nitro gagnés
                  </span>
                )}
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setAttempt((a) => a + 1);
                    resetToStart(false);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Réessayer</span>
                </button>
                {isEditorTest && onBackToEditor && (
                  <button
                    onClick={onBackToEditor}
                    className="px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-200 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Éditeur
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-3">
                Appuyez sur Espace ou cliquez pour relancer immédiatement
              </p>
            </div>
          </div>
        )}

        {playState === 'PAUSED' && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-xl p-6 text-center shadow-2xl">
              <h3 className="font-display text-3xl font-bold text-white mb-1">
                Course en pause
              </h3>
              <p className="text-sm text-slate-400 mb-6">
                {level.name} · Progression {percent}%
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={togglePause}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Reprendre</span>
                </button>
                <button
                  onClick={handleRestartFull}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-200 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Recommencer (0%)</span>
                </button>
                {isEditorTest && onBackToEditor && (
                  <button
                    onClick={onBackToEditor}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-800 text-amber-300 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>Retourner à l’éditeur</span>
                  </button>
                )}
                <button
                  onClick={onExit}
                  className="w-full px-4 py-2.5 text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Quitter vers le menu
                </button>
              </div>
            </div>
          </div>
        )}

        {playState === 'VICTORY' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-slate-900 border border-emerald-500/40 rounded-xl p-6 text-center shadow-2xl">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="font-display text-4xl font-bold text-white mb-1">
                Circuit terminé !
              </h3>
              <p className="text-sm text-slate-400 mb-5">
                {level.name} · {attempt} {attempt > 1 ? 'essais' : 'essai'} ·{' '}
                {practiceMode ? 'Mode Entraînement' : 'Mode Normal'}
              </p>

              <div className="flex items-center justify-center gap-6 py-3 px-4 mb-5 bg-slate-950/60 border border-slate-800 rounded-lg">
                <div>
                  <div className="text-xs text-slate-400">Progression</div>
                  <div className="font-mono-tabular text-xl font-bold text-emerald-400">
                    100%
                  </div>
                </div>
                <div className="w-px h-8 bg-slate-800" />
                <div>
                  <div className="text-xs text-slate-400">Récompense</div>
                  <div className="font-mono-tabular text-xl font-bold text-amber-400 flex items-center gap-1 justify-center">
                    <Sparkles className="w-4 h-4" />
                    +{earnedPoints} PTS
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleRestartFull}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Rejouer</span>
                </button>
                {isEditorTest && onBackToEditor ? (
                  <button
                    onClick={onBackToEditor}
                    className="flex-1 px-4 py-2.5 text-sm font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Retour éditeur
                  </button>
                ) : (
                  <button
                    onClick={onExit}
                    className="flex-1 px-4 py-2.5 text-sm font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Menu principal
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="w-full max-w-[1280px] flex flex-wrap items-center justify-between gap-2 mt-3 text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <span>Sauter / Planeur : Espace, Clic ou Tactile</span>
          <span aria-hidden="true">·</span>
          <span>Recommencer : R</span>
          <span aria-hidden="true">·</span>
          <span>Pause : Échap</span>
          {practiceMode && (
            <>
              <span aria-hidden="true">·</span>
              <span>Drapeau : C</span>
            </>
          )}
        </div>
        <div className="text-slate-300">
          Véhicule : {car.name} ({paint.name})
        </div>
      </div>
    </div>
  );
};
