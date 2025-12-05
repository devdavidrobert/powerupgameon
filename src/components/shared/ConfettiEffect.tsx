// src/components/shared/ConfettiEffect.tsx
import confetti from "canvas-confetti";

const ConfettiEffect = () => null;

ConfettiEffect.trigger = () => {
  const duration = 4000;
  const end = Date.now() + duration;
  (function frame() {
    confetti({ particleCount: 7, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#002060', '#F59E0B'] });
    confetti({ particleCount: 7, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#002060', '#F59E0B'] });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
};

export default ConfettiEffect; // ← Now works everywhere