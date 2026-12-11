'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from './ThemeProvider';
import { MOTION } from './MotionPrimitives';
import CommandPalette from './CommandPalette';

const NAV_ITEMS = [
  { href: '/', label: '首页', shortLabel: '首页', icon: 'home' },
  { href: '/chart', label: '排盘工作台', shortLabel: '排盘', icon: 'chart' },
  { href: '/heming', label: '双人合盘', shortLabel: '合盘', icon: 'heming' },
  { href: '/library', label: '古籍原典', shortLabel: '古籍', icon: 'library' },
  { href: '/knowledge', label: '星曜百科', shortLabel: '百科', icon: 'knowledge' },
] as const;

type NavIconType = (typeof NAV_ITEMS)[number]['icon'];

/** 移动端底部导航统一线性 SVG 图标（全站统一 1.65px 描边与圆角） */
function NavIcon({ type, active }: { type: NavIconType; active: boolean }) {
  const strokeWidth = active ? 1.9 : 1.55;
  switch (type) {
    case 'home':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(-24 12 12)" />
          <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'chart':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
          <path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" />
        </svg>
      );
    case 'heming':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9.5" cy="12" r="5.5" />
          <circle cx="14.5" cy="12" r="5.5" />
        </svg>
      );
    case 'library':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v17.5H7A2.5 2.5 0 0 0 4.5 23V5.5Z" />
          <path d="M4.5 18.5A2.5 2.5 0 0 1 7 16h12.5" />
          <path d="M9.5 7.5h6M9.5 11h4.5" />
        </svg>
      );
    case 'knowledge':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3.5 14.2 9.8 20.5 12 14.2 14.2 12 20.5 9.8 14.2 3.5 12 9.8 9.8 12 3.5Z" />
        </svg>
      );
  }
}

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const { theme, mounted, toggle } = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isDark = !mounted || theme === 'dark';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header
        className="sticky top-0 z-50 no-print transition-shadow duration-300"
        style={{
          paddingTop: 'var(--safe-top)',
          background: scrolled
            ? 'color-mix(in srgb, var(--bg-0) 94%, transparent)'
            : 'color-mix(in srgb, var(--bg-0) 84%, transparent)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: `1px solid ${scrolled ? 'var(--bdr-med)' : 'var(--bdr)'}`,
          boxShadow: scrolled ? 'var(--sh-sm)' : 'none',
        }}
      >
        <div className="container-page h-14 flex items-center justify-between gap-3">
          {/* 左侧品牌徽标 */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 no-underline group min-h-[44px]"
            style={{ color: 'var(--tx-0)' }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              style={{ color: 'var(--ac)' }}
              aria-hidden="true"
              className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[28deg]"
            >
              <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.85" />
              <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(-24 12 12)" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
              <circle
                cx="12"
                cy="12"
                r="2"
                fill="currentColor"
                className="transition-transform duration-300 group-hover:scale-125"
                style={{ transformOrigin: '12px 12px' }}
              />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="font-serif-cn text-[15px] font-semibold tracking-[0.14em]" style={{ color: 'var(--tx-0)' }}>
                司天台
              </span>
              <span className="hidden sm:block text-[9px] font-mono-num tracking-[0.22em] uppercase mt-0.5" style={{ color: 'var(--ac)' }}>
                SITIAN OBSERVATORY
              </span>
            </div>
          </Link>

          {/* 中央桌面端导航（带 layoutId 共享游标胶囊与底部古铜金细线） */}
          <nav className="hidden md:flex items-center gap-1" aria-label="主导航">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative px-3.5 py-2 text-[13px] tracking-[0.06em] no-underline rounded-lg transition-colors duration-200 hover:text-[var(--tx-0)]"
                  style={{
                    color: active ? 'var(--tx-0)' : 'var(--tx-2)',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="site-nav-pill"
                      transition={MOTION.springSnappy}
                      className="absolute inset-0 rounded-lg pointer-events-none"
                      style={{ background: 'var(--ac-bg)' }}
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="site-nav-underline"
                      transition={MOTION.springSnappy}
                      className="absolute left-3.5 right-3.5 bottom-1 h-[1.5px] rounded-full pointer-events-none"
                      style={{ background: 'var(--ac)' }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* 右侧功能区（手机端仅保留速查与昼夜切换，保持 ≥40×40px 触控友好热区） */}
          <div className="flex items-center gap-2 shrink-0">
            {/* ⌘K 速查按钮 */}
            <motion.button
              type="button"
              onClick={() => setPaletteOpen(true)}
              whileTap={{ scale: 0.96 }}
              transition={MOTION.springSnappy}
              className="flex items-center justify-center gap-2 min-w-[40px] h-10 md:h-auto md:min-w-0 px-3 md:py-1.5 rounded-full text-xs transition-colors hover:border-[var(--ac)] active:bg-[var(--ac-bg)]"
              style={{
                background: 'var(--bg-1)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-1)',
              }}
              aria-label="打开司天台速查"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ color: 'var(--ac)' }} aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <span className="inline">速查</span>
              <kbd
                className="hidden sm:inline font-mono-num text-[10px] px-1.5 py-px rounded"
                style={{ background: 'var(--bg-2)', color: 'var(--tx-3)', border: '1px solid var(--bdr)' }}
              >
                ⌘K
              </kbd>
            </motion.button>

            {/* 观星/素笺主题切换（触发 View Transition 日食扩散） */}
            <motion.button
              type="button"
              onClick={(e) => toggle(e)}
              whileTap={{ scale: 0.96 }}
              transition={MOTION.springSnappy}
              className="flex items-center justify-center gap-1.5 min-w-[40px] h-10 md:h-auto md:min-w-0 px-3 md:py-1.5 rounded-full text-xs transition-colors hover:border-[var(--ac)] active:bg-[var(--ac-bg)]"
              style={{
                background: 'var(--bg-1)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-1)',
              }}
              aria-label={isDark ? '切换为素笺浅色模式' : '切换为观星深色模式'}
            >
              <AnimatePresence mode="wait" initial={false}>
                {isDark ? (
                  <motion.svg
                    key="moon"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    style={{ color: 'var(--ac)' }}
                    initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.22, ease: MOTION.easeOutQuart }}
                    aria-hidden="true"
                  >
                    <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.8 6.8 0 0 0 9.8 9.8Z" />
                  </motion.svg>
                ) : (
                  <motion.svg
                    key="sun"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    style={{ color: 'var(--ac)' }}
                    initial={{ rotate: 45, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -45, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.22, ease: MOTION.easeOutQuart }}
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77" />
                  </motion.svg>
                )}
              </AnimatePresence>
              <span>{isDark ? '观星暗' : '素笺亮'}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* 移动端固定底部拇指导航栏（5 项主入口 + 全面屏安全区） */}
      <nav
        aria-label="移动端主导航"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 no-print"
        style={{
          paddingBottom: 'var(--safe-bottom)',
          paddingLeft: 'var(--safe-left)',
          paddingRight: 'var(--safe-right)',
          background: 'color-mix(in srgb, var(--bg-0) 95%, transparent)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderTop: '1px solid var(--bdr-med)',
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.14)',
        }}
      >
        <div className="grid grid-cols-5 items-center h-[62px] px-1.5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="relative flex flex-col items-center justify-center gap-1 h-[52px] rounded-xl no-underline transition-colors active:scale-95"
                style={{
                  color: active ? 'var(--ac)' : 'var(--tx-2)',
                }}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="mobile-nav-pill"
                      transition={MOTION.springSnappy}
                      className="absolute inset-x-1 inset-y-0.5 rounded-xl pointer-events-none"
                      style={{ background: 'var(--ac-bg)' }}
                    />
                    <motion.span
                      layoutId="mobile-nav-indicator"
                      transition={MOTION.springSnappy}
                      className="absolute top-0 left-4 right-4 h-[2px] rounded-full pointer-events-none"
                      style={{ background: 'var(--ac)' }}
                    />
                  </>
                )}
                <span className="relative z-10">
                  <NavIcon type={item.icon} active={active} />
                </span>
                <span
                  className="relative z-10 text-[11px] leading-none tracking-[0.04em]"
                  style={{ fontWeight: active ? 600 : 400 }}
                >
                  {item.shortLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
