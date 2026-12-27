"use client";

import { useEffect, useRef } from "react";

type Snowflake = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  opacity: number;
  phase: number;
  rotation: number;
  rotationSpeed: number;
  detail: boolean;
};

type MistCloud = {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  opacity: number;
  phase: number;
};

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });

    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let flakes: Snowflake[] = [];
    let clouds: MistCloud[] = [];
    let wind = 0;
    let frame = 0;
    let isVisible = document.visibilityState === "visible";

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const createFlake = (randomY = false): Snowflake => {
      const depth = Math.random();
      const detail = depth > 0.48;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -15,
        radius: detail ? 2.1 + depth * 3.2 : 0.7 + depth * 1.5,
        speed: 0.4 + depth * 1.35,
        drift: (Math.random() - 0.5) * 0.55,
        opacity: 0.28 + depth * 0.62,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 0.012,
        detail,
      };
    };

    const createMist = (): MistCloud => ({
      x: Math.random() * width,
      y: height * (0.15 + Math.random() * 0.75),
      width: 180 + Math.random() * 300,
      height: 45 + Math.random() * 95,
      speed: 0.12 + Math.random() * 0.22,
      opacity: 0.025 + Math.random() * 0.035,
      phase: Math.random() * Math.PI * 2,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      const count = Math.min(
        isMobile ? 65 : 135,
        Math.max(35, Math.floor((width * height) / 11000)),
      );

      flakes = Array.from({ length: count }, () => createFlake(true));
      clouds = Array.from({ length: isMobile ? 3 : 5 }, () => createMist());
    };

    // Draw a natural six-armed crystalline snowflake.
    const drawSnowflake = (flake: Snowflake) => {
      const sway =
        Math.sin(flake.phase + frame * 0.014) * (flake.detail ? 1.8 : 0.8);

      const x = flake.x + sway;
      const y = flake.y;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(flake.rotation);
      ctx.globalAlpha = flake.opacity;

      if (flake.detail) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(255,255,255,0.95)";
        ctx.lineWidth = 0.8;

        for (let arm = 0; arm < 6; arm++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * arm) / 6);

          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -flake.radius);
          ctx.stroke();

          // Small crystal branches on each arm.
          const branchStart = flake.radius * 0.38;
          const branchLength = flake.radius * 0.28;

          for (const position of [branchStart, branchStart * 1.65]) {
            ctx.beginPath();
            ctx.moveTo(0, -position);
            ctx.lineTo(-branchLength * 0.65, -position - branchLength);
            ctx.moveTo(0, -position);
            ctx.lineTo(branchLength * 0.65, -position - branchLength);
            ctx.stroke();
          }

          ctx.restore();
        }

        ctx.beginPath();
        ctx.arc(0, 0, 0.9, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();

        ctx.shadowColor = "rgba(255,255,255,0.9)";
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(0, 0, 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "rgba(255,255,255,0.85)";
        ctx.shadowBlur = 4;
        ctx.fill();
      }

      ctx.restore();
    };

    // Soft atmospheric snow mist.
    const drawMist = (cloud: MistCloud) => {
      const sway = Math.sin(cloud.phase + frame * 0.003) * 20;

      const gradient = ctx.createRadialGradient(
        cloud.x + sway,
        cloud.y,
        0,
        cloud.x + sway,
        cloud.y,
        cloud.width,
      );

      gradient.addColorStop(0, `rgba(255,255,255,${cloud.opacity})`);
      gradient.addColorStop(0.45, `rgba(255,255,255,${cloud.opacity * 0.5})`);
      gradient.addColorStop(1, "rgba(255,255,255,0)");

      ctx.save();
      ctx.translate(0, cloud.y);
      ctx.scale(1, cloud.height / cloud.width);
      ctx.translate(0, -cloud.y);

      ctx.fillStyle = gradient;
      ctx.fillRect(
        cloud.x - cloud.width,
        cloud.y - cloud.width,
        cloud.width * 2,
        cloud.width * 2,
      );

      ctx.restore();
    };

    const animate = () => {
      if (!isVisible) return;

      frame += 1;
      wind += (Math.sin(frame * 0.0015) * 0.16 - wind) * 0.005;

      ctx.clearRect(0, 0, width, height);

      // Mist stays behind the falling snow.
      for (const cloud of clouds) {
        drawMist(cloud);
        cloud.x += cloud.speed + wind * 2;

        if (cloud.x > width + cloud.width) {
          cloud.x = -cloud.width;
        }
      }

      for (const flake of flakes) {
        drawSnowflake(flake);

        flake.y += flake.speed;
        flake.x += flake.drift + wind * (flake.radius * 0.45 + 0.5);
        flake.rotation += flake.rotationSpeed;

        if (flake.x < -20) flake.x = width + 20;
        if (flake.x > width + 20) flake.x = -20;

        if (flake.y > height + 20) {
          Object.assign(flake, createFlake());
        }
      }

      animationFrame = window.requestAnimationFrame(animate);
    };

    const start = () => {
      window.cancelAnimationFrame(animationFrame);

      if (reducedMotion.matches) {
        ctx.clearRect(0, 0, width, height);
        clouds.forEach(drawMist);
        flakes.forEach(drawSnowflake);
        return;
      }

      if (isVisible) {
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    const handleVisibility = () => {
      isVisible = document.visibilityState === "visible";
      start();
    };

    resize();
    start();

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibility);
    reducedMotion.addEventListener("change", start);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
      reducedMotion.removeEventListener("change", start);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60]"
      style={{
        width: "100%",
        height: "100%",
      }}
    />
  );
}
