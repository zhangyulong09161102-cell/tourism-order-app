const CONFETTI_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
];

export function launchConfetti(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const w = window.innerWidth || document.documentElement.clientWidth || 1024;
  const h = window.innerHeight || document.documentElement.clientHeight || 768;

  const count = 50 + Math.floor(Math.random() * 31);
  const pieces: HTMLDivElement[] = [];

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('div');
    const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    const startX = Math.random() * w;
    const endX = startX + (Math.random() * 200 - 100);
    const rotateStart = Math.random() * 360;
    const rotateEnd = rotateStart + (Math.random() * 720 - 360);
    const duration = 1500 + Math.random() * 1000;
    const width = 6 + Math.random() * 6;
    const height = 10 + Math.random() * 10;
    const opacity = 0.8 + Math.random() * 0.2;

    piece.style.position = 'fixed';
    piece.style.left = `${startX}px`;
    piece.style.top = `-${height}px`;
    piece.style.width = `${width}px`;
    piece.style.height = `${height}px`;
    piece.style.backgroundColor = color;
    piece.style.zIndex = '2147483647';
    piece.style.pointerEvents = 'none';
    piece.style.borderRadius = '2px';
    piece.style.willChange = 'transform, opacity';
    piece.style.transform = `translate(0px, 0px) rotate(${rotateStart}deg)`;
    piece.style.opacity = String(opacity);

    document.body.appendChild(piece);
    pieces.push(piece);

    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = progress * progress;
      const y = ease * (h + height * 2);
      const currentRotate = rotateStart + (rotateEnd - rotateStart) * ease;
      const currentX = (endX - startX) * ease;
      const currentOpacity = opacity * (1 - progress);

      piece.style.transform = `translate(${currentX}px, ${y}px) rotate(${currentRotate}deg)`;
      piece.style.opacity = String(Math.max(currentOpacity, 0));

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        if (piece.parentNode) {
          piece.parentNode.removeChild(piece);
        }
      }
    };

    requestAnimationFrame(animate);
  }

  window.setTimeout(() => {
    pieces.forEach((piece) => {
      if (piece.parentNode) {
        piece.parentNode.removeChild(piece);
      }
    });
  }, 2700);
}
