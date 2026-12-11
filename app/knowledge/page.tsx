import Link from 'next/link';
import { ALL_STARS, ALL_TOPICS, getKnowledge, STAR_BRIEF_SEO, STAR_TO_SLUG } from '@/lib/seo/knowledge';
import { TOPIC_LABEL } from '@/lib/ziwei/db-analysis';
import { STAR_DESCRIPTIONS } from '@/lib/ziwei/constants';
import {
  ObservatoryItem,
  ObservatoryReveal,
  ObservatoryStagger,
  ReadingProgressBar,
  SpotlightCard,
} from '@/components/MotionPrimitives';

export const metadata = {
  title: '十四主星知识库 · 14 主星 × 13 宫位 · 司天台',
  description: '司天台基于倪海厦《天纪》体系与古籍《紫微斗数全集》《骨髓赋》编纂的星曜知识库。覆盖 14 主星在 13 个宫位的完整论断。',
  keywords: ['司天台', '东方星历', '倪海厦', '紫微斗数全集', '紫微斗数全书', '14 主星', '12 宫位'],
};

export default function KnowledgeHomePage() {
  return (
    <div style={{ background: 'var(--bg-0)', minHeight: '100vh' }}>
      <ReadingProgressBar />

      <div className="container-page max-w-5xl py-12 sm:py-14 pb-20">
        {/* Hero */}
        <ObservatoryReveal className="text-center mb-12">
          <div className="label-section mb-3">KNOWLEDGE BASE · 14 STARS × 13 TOPICS</div>
          <h1
            className="font-serif-cn font-bold tracking-[0.14em] mb-3"
            style={{ fontSize: 'clamp(30px, 4vw, 44px)', color: 'var(--tx-0)' }}
          >
            司天台 · 十四主星百科
          </h1>
          <p className="text-sm leading-relaxed max-w-xl mx-auto" style={{ color: 'var(--tx-2)' }}>
            14 主星 × 13 宫位 = <strong style={{ color: 'var(--ac)' }}>{ALL_STARS.length * ALL_TOPICS.length}</strong> 项专题 · 基于倪海厦《天纪》体系与古籍原典编纂
          </p>
        </ObservatoryReveal>

        {/* 14 主星速跳矩阵 */}
        <div className="mb-14">
          <div className="label-section text-center mb-5">十四主星谱系</div>
          <ObservatoryStagger className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {ALL_STARS.map(star => {
              const desc = STAR_DESCRIPTIONS[star];
              return (
                <ObservatoryItem key={star}>
                  <SpotlightCard className="card-glass rounded-xl transition-colors hover:border-[var(--ac)]">
                    <Link
                      href={`/knowledge/${STAR_TO_SLUG[star]}/overview`}
                      className="block p-4 text-center no-underline"
                    >
                      <div className="font-serif-cn text-xl font-bold tracking-[0.12em]" style={{ color: 'var(--tx-0)' }}>
                        {star}
                      </div>
                      {desc && (
                        <div className="text-[11px] font-mono-num mt-1" style={{ color: 'var(--ac)' }}>
                          {desc.element} · {desc.nature}
                        </div>
                      )}
                    </Link>
                  </SpotlightCard>
                </ObservatoryItem>
              );
            })}
          </ObservatoryStagger>
        </div>

        {/* 详细星曜目录 */}
        <div className="space-y-4">
          {ALL_STARS.map((star, idx) => {
            const desc = STAR_DESCRIPTIONS[star];
            return (
              <ObservatoryReveal key={star} delay={Math.min(idx * 0.03, 0.24)}>
                <div className="card-glass rounded-2xl p-4 sm:p-6 transition-colors hover:border-[var(--bdr-heavy)]">
                  <div className="flex flex-wrap items-baseline gap-3 mb-2">
                    <Link
                      href={`/knowledge/${STAR_TO_SLUG[star]}/overview`}
                      className="font-serif-cn text-xl font-bold no-underline hover:underline"
                      style={{ color: 'var(--tx-0)' }}
                    >
                      {star}星
                    </Link>
                    {desc && (
                      <span className="text-xs font-mono-num px-2 py-0.5 rounded-full" style={{ background: 'var(--ac-bg)', color: 'var(--ac)' }}>
                        {desc.element} · {desc.keywords}
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--tx-2)' }}>
                    {STAR_BRIEF_SEO[star] || ''}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {ALL_TOPICS.map(t => {
                      const k = getKnowledge(star, t);
                      if (!k.exists) return null;
                      return (
                        <Link
                          key={t}
                          href={`/knowledge/${STAR_TO_SLUG[star]}/${t}`}
                          className="inline-flex items-center min-h-[36px] sm:min-h-0 text-xs px-3 py-1.5 sm:py-1 rounded-full no-underline transition-colors duration-200 hover:border-[var(--ac)] active:bg-[var(--ac-bg)]"
                          style={{
                            background: 'var(--bg-1)',
                            border: '1px solid var(--bdr-med)',
                            color: 'var(--tx-1)',
                          }}
                        >
                          入{k.palaceName} · {TOPIC_LABEL[t]}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </ObservatoryReveal>
            );
          })}
        </div>
      </div>
    </div>
  );
}
