'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import BirthForm, { type BirthFormState } from '@/components/BirthForm';
import ChartBoard from '@/components/ChartBoard';
import InsightPanel from '@/components/InsightPanel';
import { generateChart } from '@/lib/ziwei/algorithm';
import type { BirthInfo, ZiweiChart, Palace } from '@/lib/ziwei/types';

const SHICHEN_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/**
 * 司天台排盘工作台（/chart）
 * 严格保持 import 与前两个 useState 顺序以兼容全量回归测试。
 */
export default function ChartPage() {
  const [chart, setChart] = useState<ZiweiChart | null>(null);
  const [selectedPalace, setSelectedPalace] = useState<Palace | null>(null);
  const [lastForm, setLastForm] = useState<BirthFormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleChartSubmit = (info: BirthInfo) => {
    try {
      setSubmitError(null);
      setChart(generateChart(info));
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message
          ? `排盘失败：${err.message}`
          : '排盘参数异常，请检查出生日期与时辰后重试',
      );
    }
  };

  const shiftShichen = (delta: number) => {
    if (!chart) return;
    const nextHour = (chart.birthInfo.hour + delta + 12) % 12;
    setChart(generateChart({ ...chart.birthInfo, hour: nextHour }));
    setSelectedPalace(null);
  };

  const scrollToSection = (sectionId: string) => {
    if (typeof document === 'undefined') return;
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!chart) {
    return (
      <main key="chart-form" className="container-page py-6 sm:py-14">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-6 sm:mb-8">
            <div className="label-section mb-2">TRUE SOLAR TIME · OBSERVATORY</div>
            <h1
              className="font-serif-cn text-2xl sm:text-4xl font-bold tracking-[0.14em] mb-2.5 sm:mb-3"
              style={{ color: 'var(--tx-0)' }}
            >
              司天星历排盘
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--tx-2)' }}>
              严格依循倪海厦《天纪》三合正宗体系，内建经度与均时差真太阳时校准，
              <br className="hidden sm:block" />
              即时生成十二宫星曜格局与 3D 司天星盘仪。
            </p>
          </div>
          <BirthForm
            initialData={lastForm ?? undefined}
            onFormSave={setLastForm}
            onSubmit={handleChartSubmit}
          />
          {submitError && (
            <div
              role="alert"
              className="mt-4 px-4 py-3 rounded-xl text-sm text-center"
              style={{
                background: 'color-mix(in srgb, var(--ji) 10%, var(--bg-1))',
                border: '1px solid color-mix(in srgb, var(--ji) 40%, transparent)',
                color: 'var(--ji)',
              }}
            >
              {submitError}
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main key="chart-workbench" className="container-page py-4 sm:py-7 pb-8 lg:pb-7">
      {/* 移动端吸顶双区直达条（紧贴顶栏下方，绝不遮挡 3D 提示条与底部 AI 输入框） */}
      <div
        className="lg:hidden sticky z-30 -mx-3.5 px-3.5 py-2 mb-3.5 flex items-center justify-between gap-2 no-print"
        style={{
          top: 'calc(56px + var(--safe-top))',
          background: 'color-mix(in srgb, var(--bg-0) 94%, transparent)',
          borderBottom: '1px solid var(--bdr)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => scrollToSection('chart-board-section')}
          className="flex-1 min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors active:bg-[var(--ac-bg)]"
          style={{
            background: 'var(--bg-1)',
            border: '1px solid var(--bdr-med)',
            color: 'var(--tx-0)',
          }}
        >
          十二宫命盘
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => scrollToSection('chart-insight-section')}
          className="flex-1 min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1"
          style={{
            background: 'var(--ac)',
            color: 'var(--bg-0)',
          }}
        >
          <span>{selectedPalace ? `看${selectedPalace.name}解读` : 'AI 命理解读'}</span>
          <span aria-hidden="true">↓</span>
        </motion.button>
      </div>

      <div
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3.5 mb-4 sm:mb-5"
        style={{ borderBottom: '1px solid var(--bdr)' }}
      >
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setChart(null);
              setSelectedPalace(null);
              setSubmitError(null);
              if (typeof window !== 'undefined') {
                window.scrollTo(0, 0);
              }
            }}
            className="btn-ghost group min-h-[40px] sm:min-h-0 py-1.5 px-3.5 sm:px-4 text-xs"
          >
            <span className="hover-arrow-left">←</span>
            <span>修改生辰</span>
          </motion.button>

          <div
            className="inline-flex items-center rounded-full p-0.5"
            style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr-med)' }}
            role="group"
            aria-label="快捷切换时辰定盘"
          >
            <button
              type="button"
              onClick={() => shiftShichen(-1)}
              className="min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1 text-xs rounded-full transition-colors cursor-pointer hover:text-[var(--ac)] active:bg-[var(--ac-bg)]"
              style={{ color: 'var(--tx-2)' }}
              title="切换到上一时辰命盘（定盘对比）"
            >
              ‹ 上一时辰
            </button>
            <span className="text-xs sm:text-[11px] font-mono-num px-1.5 font-medium" style={{ color: 'var(--ac)' }}>
              {SHICHEN_NAMES[chart.birthInfo.hour] ?? ''}时
            </span>
            <button
              type="button"
              onClick={() => shiftShichen(1)}
              className="min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1 text-xs rounded-full transition-colors cursor-pointer hover:text-[var(--ac)] active:bg-[var(--ac-bg)]"
              style={{ color: 'var(--tx-2)' }}
              title="切换到下一时辰命盘（定盘对比）"
            >
              下一时辰 ›
            </button>
          </div>

          <span className="text-xs font-mono-num w-full sm:w-auto" style={{ color: 'var(--tx-1)' }}>
            {chart.birthInfo.year}年{chart.birthInfo.month}月{chart.birthInfo.day}日 · {SHICHEN_NAMES[chart.birthInfo.hour] ?? ''}时 · {chart.birthInfo.gender === 'male' ? '男命' : '女命'} · {chart.wuxingJuName}
          </span>
        </div>

        <div className="text-xs sm:text-[11px] font-mono-num overflow-hidden" style={{ color: 'var(--ac)' }}>
          <AnimatePresence mode="wait">
            <motion.span
              key={selectedPalace ? selectedPalace.name : 'idle'}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {selectedPalace ? `当前聚焦：${selectedPalace.name}` : '轻点任意宫位或星曜查看解读'}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <div className="chart-workspace">
        <div id="chart-board-section" className="min-w-0 scroll-mt-[120px] lg:scroll-mt-[72px]">
          <ChartBoard chart={chart} onPalaceSelect={setSelectedPalace} />
        </div>
        <div id="chart-insight-section" className="min-w-0 lg:sticky lg:top-[72px] scroll-mt-[120px] lg:scroll-mt-[72px]">
          <InsightPanel
            chart={chart}
            selectedPalace={selectedPalace}
            onChartChange={(nextChart) => {
              setChart(nextChart);
              setSelectedPalace(null);
            }}
          />
        </div>
      </div>
    </main>
  );
}
