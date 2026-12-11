'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ZiweiChart } from '@/lib/ziwei/types';
import ShareCardCanvas, { captureShareCard, downloadDataURL, type ShareCardVariant } from './ShareCardCanvas';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  shareUrl: string;
  chart: ZiweiChart | null;
  birth: { year: string; month: string; day: string; hour: string; minute: string; gender: 'male' | 'female'; city?: string };
  highlight?: string;
}

const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.75 };
const CARD_BASE_W = 680;
const CARD_BASE_H = 420;

export default function ShareModal({ open, onClose, shareUrl, chart, birth, highlight }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [variant, setVariant] = useState<ShareCardVariant>('observatory');
  const [hideName, setHideName] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  // 弹窗打开时锁定底层滚动并支持 Esc 关闭
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  // 动态按容器宽度等比缩放 680×420 藏书海报，避免手机端横向裁剪
  useEffect(() => {
    if (!open) return;
    const el = previewContainerRef.current;
    if (!el) return;
    const updateScale = () => {
      const avail = Math.max(240, el.clientWidth - 24);
      setPreviewScale(Math.min(1, avail / CARD_BASE_W));
    };
    updateScale();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScale) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [open]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement('input');
      el.value = shareUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadImage = async () => {
    setDownloading(true);
    try {
      const dataURL = await captureShareCard();
      if (!dataURL) {
        alert('图片生成失败，请截图保存或刷新重试');
        return;
      }
      downloadDataURL(dataURL, `司天台星盘_${variant}_${Date.now()}.png`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(4, 7, 13, 0.72)', backdropFilter: 'blur(8px)' }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="命盘典藏海报卡"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={e => e.stopPropagation()}
            className="rounded-t-[24px] sm:rounded-2xl overflow-hidden card-glass flex flex-col w-full max-w-[740px] max-h-[92dvh]"
            style={{
              border: '1px solid var(--bdr-heavy)',
              paddingBottom: 'var(--safe-bottom)',
            }}
          >
            {/* 移动端抽屉把手 */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full" style={{ background: 'var(--bdr-heavy)' }} />
            </div>

            {/* 顶部标题 + 模板/隐私控制 */}
            <div
              className="px-4 sm:px-5 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0"
              style={{ borderBottom: '1px solid var(--bdr)' }}
            >
              <div className="font-serif-cn text-sm font-semibold tracking-[0.14em]" style={{ color: 'var(--tx-0)' }}>
                ✦ 命盘典藏海报卡
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                transition={{ duration: 0.18 }}
                onClick={onClose}
                className="sm:order-3 w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-base hover:border-[var(--ac)] active:bg-[var(--ac-bg)] shrink-0"
                style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr-med)', color: 'var(--tx-1)' }}
                aria-label="关闭分享弹窗"
              >
                ×
              </motion.button>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto sm:ml-auto">
                <div className="tab-container">
                  <button
                    type="button"
                    onClick={() => setVariant('observatory')}
                    className="relative tab-item text-xs min-h-[36px] sm:min-h-0 py-1.5 sm:py-1 px-3 sm:px-2.5"
                    style={{
                      background: 'transparent',
                      color: variant === 'observatory' ? 'var(--tx-0)' : 'var(--tx-2)',
                      fontWeight: variant === 'observatory' ? 600 : 400,
                    }}
                  >
                    {variant === 'observatory' && (
                      <motion.span
                        layoutId="share-variant-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-[6px] pointer-events-none"
                        style={{ background: 'var(--bg-card)', boxShadow: 'var(--sh-xs)' }}
                      />
                    )}
                    <span className="relative z-10">深空金箔版</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVariant('parchment')}
                    className="relative tab-item text-xs min-h-[36px] sm:min-h-0 py-1.5 sm:py-1 px-3 sm:px-2.5"
                    style={{
                      background: 'transparent',
                      color: variant === 'parchment' ? 'var(--tx-0)' : 'var(--tx-2)',
                      fontWeight: variant === 'parchment' ? 600 : 400,
                    }}
                  >
                    {variant === 'parchment' && (
                      <motion.span
                        layoutId="share-variant-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-[6px] pointer-events-none"
                        style={{ background: 'var(--bg-card)', boxShadow: 'var(--sh-xs)' }}
                      />
                    )}
                    <span className="relative z-10">素笺印章版</span>
                  </button>
                </div>

                <label className="flex items-center gap-2 min-h-[38px] text-xs cursor-pointer" style={{ color: 'var(--tx-1)' }}>
                  <input
                    type="checkbox"
                    checked={hideName}
                    onChange={e => setHideName(e.target.checked)}
                    className="w-4 h-4"
                    style={{ accentColor: 'var(--ac)' }}
                  />
                  隐藏姓名
                </label>
              </div>
            </div>

            {/* 自适应等比缩放预览区（导出仍保持 680×420 高清 PNG） */}
            <div
              ref={previewContainerRef}
              className="p-3 sm:p-5 flex justify-center items-center overflow-y-auto overscroll-contain flex-1 min-h-0"
              style={{ background: 'var(--bg-1)' }}
            >
              {chart && (
                <div
                  id="share-card-preview-frame"
                  style={{
                    width: `${Math.round(CARD_BASE_W * previewScale)}px`,
                    height: `${Math.round(CARD_BASE_H * previewScale)}px`,
                    overflow: 'hidden',
                    borderRadius: '14px',
                    flexShrink: 0,
                  }}
                >
                  <div
                    id="share-card-scale-wrap"
                    style={{
                      width: `${CARD_BASE_W}px`,
                      height: `${CARD_BASE_H}px`,
                      transform: previewScale < 1 ? `scale(${previewScale})` : 'none',
                      transformOrigin: 'top left',
                    }}
                  >
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${variant}-${hideName}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <ShareCardCanvas
                          chart={chart}
                          birth={birth}
                          highlight={highlight}
                          variant={variant}
                          hideName={hideName}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </div>

            {/* 操作区 */}
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-2.5 sm:gap-3 shrink-0" style={{ borderTop: '1px solid var(--bdr)' }}>
              <motion.button
                type="button"
                whileTap={downloading ? {} : { scale: 0.98 }}
                onClick={downloadImage}
                disabled={downloading}
                className="btn-primary flex-1 min-h-[46px]"
                style={{ opacity: downloading ? 0.65 : 1 }}
              >
                {downloading ? '正在渲染高清藏书卡…' : '⬇ 保存高清藏书海报 PNG'}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={copyLink}
                className="btn-ghost flex-1 min-h-[46px]"
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={copied ? 'copied' : 'copy'}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                  >
                    {copied ? '✓ 已复制命盘链接' : '复制本页链接'}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
