'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { launchConfetti } from '@/lib/confetti';

const KEY = 'success-flash';

export default function SuccessOverlay(): JSX.Element | null {
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState('订单已确认');
  const hasChecked = useRef(false);
  const hideTimerRef = useRef<number | null>(null);
  const confettiLaunched = useRef(false);

  const show = useCallback((text?: string) => {
    if (text) setLabel(text);
    setVisible(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      confettiLaunched.current = false;
    }, 2000);

    // 触发烟花动画
    if (!confettiLaunched.current) {
      confettiLaunched.current = true;
      try {
        launchConfetti();
      } catch {
        // ignore
      }
    }
  }, []);

  // 页面加载后延迟检查 localStorage，避免页面加载时立即显示
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hasChecked.current) return;

    hasChecked.current = true;

    // 延迟 100ms 检查，让页面先加载完成
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { label?: string; ts?: number } | null;
          if (parsed && typeof parsed.ts === 'number') {
            show(parsed.label || '订单已确认');
            localStorage.removeItem(KEY);
          }
        }
      } catch {
        // ignore
      }
    }, 100);

    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as { label?: string; ts?: number } | null;
          if (parsed && typeof parsed.ts === 'number') {
            show(parsed.label || '订单已确认');
            localStorage.removeItem(KEY);
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', onStorage);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [show]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2147483646,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontSize: '28px',
          fontWeight: 700,
          color: '#ffffff',
          textAlign: 'center',
          padding: '24px 40px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <span style={{ fontSize: '36px' }}>🎉</span>
        <span>{label}</span>
        <span style={{ fontSize: '36px' }}>✨</span>
      </div>
    </div>
  );
}
