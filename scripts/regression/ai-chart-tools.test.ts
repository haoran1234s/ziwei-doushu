/**
 * AI 排盘与多时辰定盘工具回归测试
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// Node 下单独执行 tsx 时，stub Next.js 虚拟模块 'server-only'
const require = createRequire(import.meta.url);
const Module = require('node:module') as {
  _load: (request: string, parent: unknown, isMain: boolean) => unknown;
};
const originalLoad = Module._load;
Module._load = function (request: string, parent: unknown, isMain: boolean) {
  if (request === 'server-only') return {};
  return originalLoad.call(this, request, parent, isMain);
};

async function main() {
  const { executeZiweiTool, resolveLocationLongitude } = await import('../../lib/ai/chart-tools');
  const { generateTrueSolarChart } = await import('../../lib/ziwei/chart-entry');

  // 1. 地名经度匹配
  const yingcheng = resolveLocationLongitude('湖北应城');
  assert.equal(yingcheng.matched, true);
  assert.equal(yingcheng.province, '湖北省');
  assert.equal(yingcheng.longitude, 113.57);

  const haidian = resolveLocationLongitude('北京市海淀区');
  assert.equal(haidian.matched, true);
  assert.equal(haidian.province, '北京市');
  assert.equal(haidian.city, '海淀');
  assert.equal(haidian.longitude, 116.3);

  // 2. 公历 + 真太阳时单盘排演（与 generateTrueSolarChart 一致）
  const singleRes = await executeZiweiTool(
    'generate_ziwei_chart',
    JSON.stringify({
      calendar: 'solar',
      year: 1995,
      month: 5,
      day: 12,
      clockHour: 15,
      clockMinute: 30,
      gender: 'male',
      location: '湖北应城',
    }),
  );
  assert.ok(singleRes.charts && singleRes.charts.length === 1, '单盘工具应返回 1 张命盘');
  const direct = generateTrueSolarChart(
    { year: 1995, month: 5, day: 12, hour: 0, gender: 'male', longitude: 113.57 },
    { year: 1995, month: 5, day: 12, clockHour: 15, clockMinute: 30 },
  );
  assert.equal(singleRes.charts[0].chart.birthInfo.hour, direct.birthInfo.hour);
  assert.equal(singleRes.charts[0].chart.mingGongBranch, direct.mingGongBranch);
  assert.equal(singleRes.charts[0].chart.wuxingJu, direct.wuxingJu);
  assert.ok(singleRes.content.includes('申时'), '应明确标注换算后的申时');

  // 3. 农历排盘与非法闰月拦截
  const lunarRes = await executeZiweiTool(
    'generate_ziwei_chart',
    JSON.stringify({
      calendar: 'lunar',
      year: 1995,
      month: 8,
      day: 15,
      isLeapMonth: true,
      shichen: '酉时',
      gender: 'female',
    }),
  );
  assert.ok(lunarRes.charts && lunarRes.charts.length === 1, '1995 年有闰八月，应成功排盘');
  assert.equal(lunarRes.charts[0].chart.birthInfo.hour, 9);

  const badLunar = await executeZiweiTool(
    'generate_ziwei_chart',
    JSON.stringify({
      calendar: 'lunar',
      year: 1995,
      month: 5,
      day: 15,
      isLeapMonth: true,
      shichen: '申时',
      gender: 'male',
    }),
  );
  assert.ok(!badLunar.charts, '1995 年无闰五月，不得排出错盘');
  assert.ok(/闰[8八]月/.test(badLunar.content), '应提示正确的闰月信息');

  // 4. 时间段多时辰定盘对比（15:00-18:00 湖北应城覆盖未/申/酉时）
  const compareRes = await executeZiweiTool(
    'compare_shichen_charts',
    JSON.stringify({
      calendar: 'solar',
      year: 1995,
      month: 5,
      day: 12,
      startHour: 15,
      endHour: 18,
      gender: 'male',
      location: '应城',
    }),
  );
  assert.ok(compareRes.charts && compareRes.charts.length >= 2, '15:00-18:00 至少应排出 2 张候选命盘');
  const shichenSet = new Set(compareRes.charts.map((c) => c.shichen));
  assert.ok(shichenSet.has('申时') && shichenSet.has('酉时'), '候选盘必须包含申时与酉时');
  assert.ok(compareRes.content.includes('各候选时辰核心宫位速览'));

  // 5. Gemini OpenAI 兼容层多轮 Tool Calling：透传 extra_content.google.thought_signature 与无 index 并行调用
  const { createOpenAiSseResponse, createOpenAiToolSseResponse, getAiConfig } = await import(
    '../../lib/ai/openai-sse'
  );
  const encoder = new TextEncoder();
  const makeSseResponse = (chunks: string[]) =>
    new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(chunk));
          }
          controller.close();
        },
      }),
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    );

  const origFetch = globalThis.fetch;
  const savedEnv = {
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
    OPENAI_MODEL: process.env.OPENAI_MODEL,
    OPENAI_FALLBACK_MODELS: process.env.OPENAI_FALLBACK_MODELS,
    OPENAI_REASONING_EFFORT: process.env.OPENAI_REASONING_EFFORT,
  };

  try {
    process.env.OPENAI_API_KEY = 'test-key';
    process.env.OPENAI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';
    process.env.OPENAI_MODEL = 'gemini-3.8-flash';
    process.env.OPENAI_FALLBACK_MODELS = 'none';
    delete process.env.OPENAI_REASONING_EFFORT;

    const capturedPayloads: Array<{ messages: Array<Record<string, unknown>> }> = [];
    const executedTools: Array<{ name: string; args: string }> = [];

    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        messages: Array<Record<string, unknown>>;
      };
      capturedPayloads.push(body);

      if (capturedPayloads.length === 1) {
        // 模拟 Gemini 兼容层：省略 index 的并发 tool_calls + 首个调用带 thought_signature + 后续参数分片
        return makeSseResponse([
          `data: ${JSON.stringify({
            choices: [
              {
                delta: {
                  extra_content: { google: { thought_signature: 'MSG_SIG_001' } },
                  tool_calls: [
                    {
                      id: 'call_gemini_1',
                      type: 'function',
                      function: { name: 'generate_ziwei_chart', arguments: '{"year":1995,' },
                      extra_content: { google: { thought_signature: 'TOOL_SIG_ABC' } },
                    },
                  ],
                },
              },
            ],
          })}\n\n`,
          `data: ${JSON.stringify({
            choices: [
              {
                delta: {
                  tool_calls: [
                    {
                      function: { arguments: '"month":5,"day":12,"shichen":"申时","gender":"male"}' },
                      extra_content: { google: { thought_signature: '' } },
                    },
                    {
                      id: 'call_gemini_2',
                      type: 'function',
                      function: {
                        name: 'compare_shichen_charts',
                        arguments: '{"year":1995,"month":5,"day":12,"shichenList":["申","酉"],"gender":"male"}',
                      },
                    },
                  ],
                },
              },
            ],
          })}\n\n`,
          'data: [DONE]\n\n',
        ]);
      }

      return makeSseResponse([
        `data: ${JSON.stringify({ choices: [{ delta: { content: '已完成 Gemini 双工具推演。' } }] })}\n\n`,
        'data: [DONE]\n\n',
      ]);
    }) as typeof globalThis.fetch;

    const sseRes = await createOpenAiToolSseResponse({
      messages: [{ role: 'user', content: '帮我排 1995-05-12 申时男盘并对比申酉两盘' }],
      tools: [
        {
          type: 'function',
          function: { name: 'generate_ziwei_chart', description: 'test', parameters: { type: 'object' } },
        },
      ],
      executeTool: async (name, args) => {
        executedTools.push({ name, args });
        return { content: `ok:${name}` };
      },
    });

    const sseText = await sseRes.text();
    assert.ok(sseText.includes('已完成 Gemini 双工具推演。'), '第二轮应正常返回最终解读文本');
    assert.equal(capturedPayloads.length, 2, '应发起两轮上游请求');
    assert.equal(executedTools.length, 2, '省略 index 的并行工具调用应拆分为 2 次独立执行');
    assert.equal(executedTools[0].name, 'generate_ziwei_chart');
    assert.equal(executedTools[1].name, 'compare_shichen_charts');

    const round2Messages = capturedPayloads[1].messages;
    const assistantMsg = round2Messages.find((m) => m.role === 'assistant') as
      | {
          extra_content?: { google?: { thought_signature?: string } };
          tool_calls?: Array<{
            id: string;
            extra_content?: { google?: { thought_signature?: string } };
          }>;
        }
      | undefined;

    assert.ok(assistantMsg, '第二轮请求必须包含上一轮 assistant tool_calls 消息');
    assert.equal(
      assistantMsg.extra_content?.google?.thought_signature,
      'MSG_SIG_001',
      '消息级 extra_content 必须原样回传',
    );
    assert.equal(assistantMsg.tool_calls?.length, 2);
    assert.equal(
      assistantMsg.tool_calls?.[0]?.extra_content?.google?.thought_signature,
      'TOOL_SIG_ABC',
      '工具调用级 thought_signature 必须原样回传且不被后续空分片覆盖',
    );
    assert.equal(
      'extra_content' in (assistantMsg.tool_calls?.[1] ?? {}),
      false,
      '未返回 extra_content 的调用不应强行附加空字段',
    );

    // 6. 验证第二轮若返回 thought_signature 相关 400 错误时，不会误触发降级重试
    let roundFailCalls = 0;
    globalThis.fetch = (async () => {
      roundFailCalls++;
      if (roundFailCalls === 1) {
        return makeSseResponse([
          `data: ${JSON.stringify({
            choices: [
              {
                delta: {
                  tool_calls: [
                    {
                      index: 0,
                      id: 'call_sig_err',
                      type: 'function',
                      function: { name: 'generate_ziwei_chart', arguments: '{}' },
                    },
                  ],
                },
              },
            ],
          })}\n\n`,
          'data: [DONE]\n\n',
        ]);
      }
      return new Response(
        JSON.stringify({
          error: { message: 'Function call is missing a thought_signature in functionCall parts.' },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof globalThis.fetch;

    const errRes = await createOpenAiToolSseResponse({
      messages: [{ role: 'user', content: '测试签名错误不误降级' }],
      tools: [
        {
          type: 'function',
          function: { name: 'generate_ziwei_chart', description: 'test', parameters: { type: 'object' } },
        },
      ],
      executeTool: async () => ({ content: 'ok' }),
    });
    const errSseText = await errRes.text();
    assert.equal(roundFailCalls, 2, '第二轮 400 不应被误判为不支持 tools 而发起第三次无工具重试');
    assert.ok(errSseText.includes('thought_signature'), '应把真实上游错误透传给前端');

    // 7. Gemini 4 Hydrogen + reasoning_effort=medium：透传 reasoning_effort 且省略 temperature，并支持默认兜底
    process.env.OPENAI_MODEL = 'gemini-4-hydrogen';
    process.env.OPENAI_REASONING_EFFORT = 'medium';
    delete process.env.OPENAI_FALLBACK_MODELS;

    const cfg = getAiConfig();
    assert.equal(cfg.model, 'gemini-4-hydrogen');
    assert.equal(cfg.reasoningEffort, 'medium');
    assert.deepEqual(cfg.fallbackModels, ['gemini-3.8-flash', 'gemini-3.5-flash-lite']);

    const hydrogenRequests: Array<Record<string, unknown>> = [];
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      hydrogenRequests.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
      return makeSseResponse([
        `data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\n`,
        'data: [DONE]\n\n',
      ]);
    }) as typeof globalThis.fetch;

    const sseOnlyRes = await createOpenAiSseResponse([{ role: 'user', content: '合盘测试' }]);
    assert.ok((await sseOnlyRes.text()).includes('ok'));
    const toolSseRes = await createOpenAiToolSseResponse({
      messages: [{ role: 'user', content: '单盘测试' }],
      tools: [],
      executeTool: async () => ({ content: '' }),
    });
    assert.ok((await toolSseRes.text()).includes('ok'));

    assert.equal(hydrogenRequests.length, 2);
    for (const reqBody of hydrogenRequests) {
      assert.equal(reqBody.model, 'gemini-4-hydrogen');
      assert.equal(reqBody.reasoning_effort, 'medium', '应向 Gemini 4 Hydrogen 透传 reasoning_effort=medium');
      assert.equal('temperature' in reqBody, false, 'Gemini 4 模型不应发送被忽略的 temperature 参数');
    }

    // 8. 验证主模型首次 503 先重试 1 次而不立即降级；连续两次 503 再切备用模型
    const retryModels: string[] = [];
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const reqBody = JSON.parse(String(init?.body ?? '{}')) as { model: string };
      retryModels.push(reqBody.model);
      if (retryModels.length === 1) {
        return new Response(JSON.stringify({ error: { message: 'high demand' } }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return makeSseResponse([
        `data: ${JSON.stringify({ choices: [{ delta: { content: 'retry-ok' } }] })}\n\n`,
        'data: [DONE]\n\n',
      ]);
    }) as typeof globalThis.fetch;

    const retryOkRes = await createOpenAiToolSseResponse({
      messages: [{ role: 'user', content: '测试主模型503重试一次' }],
      tools: [],
      executeTool: async () => ({ content: '' }),
    });
    const retryOkText = await retryOkRes.text();
    assert.deepEqual(retryModels, ['gemini-4-hydrogen', 'gemini-4-hydrogen']);
    assert.ok(retryOkText.includes('retry-ok'));
    assert.equal(retryOkText.includes('已自动切换至备用模型'), false);

    const fallbackModelsCalled: string[] = [];
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const reqBody = JSON.parse(String(init?.body ?? '{}')) as { model: string };
      fallbackModelsCalled.push(reqBody.model);
      if (reqBody.model === 'gemini-4-hydrogen') {
        return new Response(JSON.stringify({ error: { message: 'high demand' } }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return makeSseResponse([
        `data: ${JSON.stringify({ choices: [{ delta: { content: 'fallback-ok' } }] })}\n\n`,
        'data: [DONE]\n\n',
      ]);
    }) as typeof globalThis.fetch;

    const fallbackOkRes = await createOpenAiToolSseResponse({
      messages: [{ role: 'user', content: '测试主模型连续两次503后降级' }],
      tools: [],
      executeTool: async () => ({ content: '' }),
    });
    const fallbackOkText = await fallbackOkRes.text();
    assert.deepEqual(fallbackModelsCalled, [
      'gemini-4-hydrogen',
      'gemini-4-hydrogen',
      'gemini-3.8-flash',
    ]);
    assert.ok(fallbackOkText.includes('已自动切换至备用模型（gemini-3.8-flash）'));
    assert.ok(fallbackOkText.includes('fallback-ok'));
  } finally {
    globalThis.fetch = origFetch;
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = v;
      }
    }
  }

  console.log('✓ AI 排盘与多时辰定盘工具回归测试全部通过');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
