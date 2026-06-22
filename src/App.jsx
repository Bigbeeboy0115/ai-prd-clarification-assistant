import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Blocks,
  BotMessageSquare,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FilePenLine,
  FileQuestion,
  FileText,
  Flame,
  History,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Rocket,
  Route,
  Save,
  ScanSearch,
  Sparkles,
  Trash2,
  TriangleAlert,
  Users,
  WandSparkles,
} from 'lucide-react';

const DRAFT_KEY = 'ai-prd-assistant-draft-v2';
const HISTORY_KEY = 'ai-prd-assistant-history-v2';

const initialForm = {
  idea: '',
  users: '',
  scenario: '',
  problem: '',
  competitors: '',
};

const stepItems = [
  { id: 0, label: '首页', icon: Sparkles },
  { id: 1, label: '输入', icon: FilePenLine },
  { id: 2, label: '澄清', icon: MessageSquareText },
  { id: 3, label: '方案', icon: ClipboardCheck },
];

const scenarioCards = [
  { title: '产品需求澄清', icon: MessageSquareText },
  { title: '研发提效', icon: Rocket },
  { title: 'PRD 草稿生成', icon: FileText },
  { title: '方案验证', icon: ScanSearch },
];

const valueCards = [
  '减少沟通成本',
  '提升需求表达质量',
  '帮助研发理解需求',
];

const generationVariants = [
  {
    focus: '先锁定 MVP 边界，再补齐数据、权限和协作链路。',
    metric: 'PRD 初稿生成耗时、需求评审返工次数、研发理解一致性',
  },
  {
    focus: '先完成从想法到可评审文档的闭环，再扩展导出和多人协作。',
    metric: '澄清问题完成率、复制使用率、评审一次通过率',
  },
  {
    focus: '先让用户快速拿到结构化草稿，再通过模板沉淀提升输出稳定性。',
    metric: '方案生成成功率、待补充信息数量、后续修改次数',
  },
];

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function cleanText(value, fallback = '待补充') {
  const text = String(value || '').trim();
  return text || fallback;
}

function splitItems(value) {
  return String(value || '')
    .split(/[，,。；;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function inferTags(form) {
  const text = `${form.idea} ${form.users} ${form.scenario} ${form.problem} ${form.competitors}`;
  const tags = [];
  if (/协作|团队|评审|研发|设计|产品|项目|排期/.test(text)) tags.push('协作流程');
  if (/数据|分析|指标|报表|看板|统计/.test(text)) tags.push('数据洞察');
  if (/权限|角色|组织|企业|管理员|接口/.test(text)) tags.push('权限与集成');
  if (/生成|自动|AI|智能|模型|Agent|助手/.test(text)) tags.push('AI 生成');
  if (/移动|小程序|App|手机/.test(text)) tags.push('移动体验');
  if (/客服|工单|评论|运营|销售|增长/.test(text)) tags.push('业务提效');
  return tags.length ? tags : ['需求澄清', 'MVP 验证', '研发提效'];
}

function makeClarifyingQuestions(form) {
  const scenario = cleanText(form.scenario, '这个场景');
  return [
    {
      id: 'targetUser',
      question: '目标用户是谁？请描述核心角色、使用频率和决策人。',
      hint: '例如：产品经理每天使用，研发负责人参与评审。',
    },
    {
      id: 'pain',
      question: '用户当前痛点是什么？现在通常用什么方式解决？',
      hint: '例如：需求信息分散，评审前需要反复补材料。',
    },
    {
      id: 'successMetric',
      question: '这个功能的核心成功指标是什么？',
      hint: '例如：PRD 生成时间减少 60%，评审返工减少 30%。',
    },
    {
      id: 'pages',
      question: '需要哪些关键页面？',
      hint: '例如：首页、需求输入页、AI 澄清页、结果页、历史记录页。',
    },
    {
      id: 'data',
      question: '是否涉及权限、数据存储或第三方接口？',
      hint: '例如：第一版只做本地存储，后续接入知识库和飞书。',
    },
    {
      id: 'mvp',
      question: '最小可行版本需要包含哪些功能？哪些可以后置？',
      hint: '例如：先做单项目生成，暂不做团队协作和导出 PDF。',
    },
    {
      id: 'workflow',
      question: `用户在「${scenario}」里完成任务的关键路径是什么？`,
      hint: '例如：输入想法、回答问题、生成方案、复制给团队评审。',
    },
    {
      id: 'risk',
      question: '有哪些潜在风险或边界情况？',
      hint: '例如：输入过于模糊、生成内容空泛、权限边界不清。',
    },
  ];
}

function deriveModules(form, answers) {
  const tags = inferTags(form);
  const pages = splitItems(answers.pages);
  const mvp = splitItems(answers.mvp);
  const modules = [
    '需求信息采集表单',
    'AI 澄清问题生成',
    '澄清回答编辑区',
    '结构化 PRD 生成',
    '结果复制与重新生成',
    '本地历史记录',
  ];

  if (tags.includes('协作流程')) modules.push('评审材料整理');
  if (tags.includes('数据洞察')) modules.push('方案质量评分');
  if (tags.includes('权限与集成')) modules.push('权限与数据接口说明');
  if (tags.includes('AI 生成')) modules.push('Prompt 模板管理');
  if (form.competitors.trim()) modules.push('竞品参考与差异点记录');
  pages.slice(0, 2).forEach((page) => modules.push(`${page}模块`));
  mvp.slice(0, 2).forEach((item) => modules.push(item));

  return [...new Set(modules)].slice(0, 9);
}

function buildResult(form, questions, answers, regenerateCount) {
  const variant = generationVariants[regenerateCount % generationVariants.length];
  const tags = inferTags(form);
  const modules = deriveModules(form, answers);
  const pages = splitItems(answers.pages);
  const missing = questions
    .filter((item) => !String(answers[item.id] || '').trim())
    .map((item) => item.question.replace(/[？?].*$/, ''));

  const user = cleanText(answers.targetUser || form.users);
  const pain = cleanText(answers.pain || form.problem);
  const metric = cleanText(answers.successMetric, variant.metric);
  const competitorNote = form.competitors.trim()
    ? `已有参考或竞品：${form.competitors.trim()}，后续方案需要明确差异化价值。`
    : '当前暂无明确竞品信息，后续可补充同类产品体验和差异分析。';

  return {
    id: `${Date.now()}`,
    title: cleanText(form.idea, '未命名需求').slice(0, 36),
    createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    summary: [
      `围绕「${cleanText(form.idea)}」，为 ${user} 提供从模糊想法到结构化产品方案的辅助流程。`,
      `系统通过 AI 式追问补齐目标用户、痛点、成功指标、关键页面、MVP 范围和风险边界。`,
      competitorNote,
      variant.focus,
    ],
    users: [
      user,
      `主要使用场景：${cleanText(form.scenario, '需求评审前的方案整理和跨团队对齐')}`,
      '协作对象包括产品经理、设计师、研发负责人和业务方。',
    ],
    pain: [
      pain,
      '模糊想法难以直接进入研发排期，需求背景、边界和验收口径容易缺失。',
      'PRD 初稿反复修改，评审时经常临时补充流程、页面和异常情况。',
    ],
    modules,
    flow: [
      '用户进入首页，确认工具定位和适用场景。',
      '填写产品想法、目标用户、使用场景、问题和已有方案或竞品。',
      '系统生成澄清问题，用户补充指标、页面、MVP 和风险信息。',
      '系统合成需求摘要、功能模块、页面结构、PRD 草稿和验收标准。',
      '用户复制结果或保存到历史记录，用于评审、截图或继续迭代。',
    ],
    pages: pages.length
      ? pages
      : ['首页', '需求输入页', 'AI 澄清页', '结果页', '历史记录区'],
    prd: [
      `项目名称：${cleanText(form.idea)}。`,
      `需求背景：${pain}。当前信息需要被整理为团队可理解、可评审、可拆解的方案。`,
      `目标用户：${user}。`,
      `核心目标：让用户在一次连续流程中完成需求澄清和 PRD 初稿生成。`,
      `核心范围：${modules.slice(0, 6).join('、')}。`,
      `成功指标：${metric}。`,
      `已有方案或竞品：${cleanText(form.competitors, '暂无，后续需要补充竞品参考和差异点')}。`,
      missing.length ? `待补充信息：${missing.join('、')}。` : '当前澄清信息较完整，可进入方案评审。',
    ],
    acceptance: [
      '当用户未填写必填信息时，系统给出明确提示且不进入下一步。',
      '当用户完成需求输入后，系统能生成 5-8 个与输入相关的澄清问题。',
      '当用户点击生成方案后，结果页完整展示 PRD 相关模块。',
      '当用户点击复制结果时，系统复制 Markdown 内容并给出反馈。',
      '当用户点击保存到历史记录时，刷新页面后仍可查看并恢复该方案。',
    ],
    risks: [
      '规则模拟无法真正理解复杂业务上下文，真实产品需要接入大模型和知识库。',
      tags.includes('权限与集成') ? '权限、数据存储和第三方接口边界需要在研发前明确。' : '行业模板和追问策略需要继续沉淀，否则输出可能偏通用。',
      '输入过短或回答缺失时，生成内容会出现待补充项，需要在评审前二次确认。',
    ],
    nextSteps: [
      '接入真实大模型 API，提升追问和 PRD 生成质量。',
      '增加流程图、页面原型、测试用例和研发任务拆解。',
      '支持导出 Markdown / PDF PRD，并同步到飞书、Notion 或 Confluence。',
      '增加多人协作、评论、版本对比和 PRD 质量评分。',
    ],
  };
}

function resultToMarkdown(result) {
  const section = (title, items) => `## ${title}\n${items.map((item) => `- ${item}`).join('\n')}`;
  return [
    '# AI 需求澄清与 PRD 生成方案',
    section('需求摘要', result.summary),
    section('目标用户', result.users),
    section('核心痛点', result.pain),
    section('功能模块列表', result.modules),
    section('用户操作流程', result.flow),
    section('页面结构建议', result.pages),
    section('PRD 草稿', result.prd),
    section('验收标准', result.acceptance),
    section('风险点', result.risks),
    section('后续优化建议', result.nextSteps),
  ].join('\n\n');
}

function Button({ children, icon: Icon, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-slate-950 text-white hover:bg-slate-800',
    secondary: 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50',
    subtle: 'bg-teal-50 text-teal-800 hover:bg-teal-100',
    danger: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
  };

  return (
    <button
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-55',
        styles[variant],
        className,
      )}
      {...props}
    >
      {Icon && <Icon className={cn('h-4 w-4', Icon === LoaderCircle && 'animate-spin')} />}
      <span>{children}</span>
    </button>
  );
}

function Alert({ type = 'error', children }) {
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm',
        type === 'success'
          ? 'border-teal-200 bg-teal-50 text-teal-800'
          : 'border-rose-200 bg-rose-50 text-rose-700',
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

function Stepper({ currentStep }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white/85 p-2 shadow-sm backdrop-blur">
      {stepItems.map((item, index) => {
        const Icon = item.icon;
        return (
          <div key={item.id} className="flex min-w-0 flex-1 items-center">
            <div
              className={cn(
                'flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm transition',
                currentStep === item.id
                  ? 'bg-slate-950 text-white'
                  : currentStep > item.id
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-500',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </div>
            {index < stepItems.length - 1 && <div className="mx-1 hidden h-px w-6 bg-slate-200 sm:block" />}
          </div>
        );
      })}
    </div>
  );
}

function TextAreaField({ label, value, onChange, placeholder, rows = 4 }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-200"
      />
    </label>
  );
}

function AppShell({ step, children }) {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-white shadow-soft">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-950">AI PRD Assistant</p>
              <p className="text-xs text-slate-500">需求澄清到方案草稿</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-600 shadow-sm sm:flex">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            localStorage 已启用
          </div>
        </header>
        <Stepper currentStep={step} />
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}

function HomePage({ onStart }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
      <div className="grid gap-0 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="p-6 sm:p-8 lg:p-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-sm font-medium text-teal-800">
            <WandSparkles className="h-4 w-4" />
            AI Native 产品设计 Demo
          </div>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight text-slate-950 sm:text-5xl">
            AI 需求澄清与 PRD 生成助手
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            把模糊想法转化为结构化产品方案
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {scenarioCards.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-900 shadow-sm">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="font-semibold text-slate-900">{item.title}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {valueCards.map((value) => (
              <div key={value} className="flex items-center gap-2 rounded-2xl bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {value}
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button icon={ArrowRight} onClick={onStart}>
              开始生成 PRD
            </Button>
            <span className="inline-flex items-center rounded-xl bg-slate-100 px-4 py-2 text-sm text-slate-600">
              无后端 · 规则模拟 AI · 本地保存
            </span>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-950 p-6 text-white lg:border-l lg:border-t-0 lg:p-8">
          <div className="grid h-full content-center gap-4">
            {[
              ['01', '输入想法', '记录用户、场景、问题和竞品参考'],
              ['02', 'AI 追问', '补齐目标、边界、指标和风险'],
              ['03', '生成 PRD', '输出流程、模块、页面和验收标准'],
            ].map(([number, title, desc]) => (
              <div key={number} className="rounded-2xl border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-teal-200">{number}</p>
                <p className="mt-2 text-lg font-semibold">{title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function InputPage({ form, setForm, onClarify, onClearDraft, error, loading }) {
  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <section className="grid gap-6 lg:grid-cols-[0.78fr_0.22fr]">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-7">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-teal-700">Step 1</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-950">需求输入</h2>
          </div>
          <Button variant="secondary" icon={Trash2} onClick={onClearDraft}>
            清空草稿
          </Button>
        </div>

        <div className="grid gap-5">
          <TextAreaField
            label="产品想法"
            value={form.idea}
            onChange={(value) => updateForm('idea', value)}
            placeholder="例如：做一个帮助 PM 把模糊想法转成 PRD 的 AI 工具"
          />
          <div className="grid gap-5 md:grid-cols-2">
            <TextAreaField
              label="目标用户"
              value={form.users}
              onChange={(value) => updateForm('users', value)}
              placeholder="例如：产品经理、设计师、研发负责人"
              rows={3}
            />
            <TextAreaField
              label="使用场景"
              value={form.scenario}
              onChange={(value) => updateForm('scenario', value)}
              placeholder="例如：需求评审前快速生成初稿"
              rows={3}
            />
          </div>
          <TextAreaField
            label="希望解决的问题"
            value={form.problem}
            onChange={(value) => updateForm('problem', value)}
            placeholder="例如：想法太散，评审材料不完整，研发很难估时"
          />
          <TextAreaField
            label="当前已有方案或竞品"
            value={form.competitors}
            onChange={(value) => updateForm('competitors', value)}
            placeholder="例如：Notion AI、飞书文档模板、团队内部 PRD 模板"
            rows={3}
          />
          {error && <Alert>{error}</Alert>}
          <div className="flex flex-wrap justify-end gap-3">
            <Button icon={loading ? LoaderCircle : BotMessageSquare} onClick={onClarify} disabled={loading}>
              {loading ? '澄清中...' : '开始 AI 澄清'}
            </Button>
          </div>
        </div>
      </div>

      <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ListChecks className="h-4 w-4" />
          输入完整度
        </div>
        <div className="mt-5 space-y-3">
          {[
            ['产品想法', form.idea],
            ['目标用户', form.users],
            ['使用场景', form.scenario],
            ['解决问题', form.problem],
            ['竞品参考', form.competitors],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-600">{label}</span>
              <span
                className={cn(
                  'rounded-full px-2 py-1 text-xs font-semibold',
                  value.trim() ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-500',
                )}
              >
                {value.trim() ? '已填写' : '待填写'}
              </span>
            </div>
          ))}
        </div>
      </aside>
    </section>
  );
}

function ClarifyPage({ questions, answers, setAnswers, onBack, onGenerate, error, loading }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-7">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm font-semibold text-teal-700">Step 2</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-950">AI 澄清</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            系统已基于输入生成 {questions.length} 个澄清问题，用于补齐 PRD 关键上下文。
          </p>
        </div>
        <Button variant="secondary" icon={ArrowLeft} onClick={onBack}>
          返回修改
        </Button>
      </div>

      {!questions.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <Inbox className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-semibold text-slate-900">暂无澄清问题</p>
          <p className="mt-1 text-sm text-slate-500">请先完成需求输入。</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {questions.map((item, index) => (
            <label key={item.id} className="block rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <span className="mb-2 flex items-start gap-2 text-sm font-semibold leading-6 text-slate-900">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs text-slate-700 shadow-sm">
                  {index + 1}
                </span>
                {item.question}
              </span>
              <textarea
                value={answers[item.id] || ''}
                onChange={(event) => setAnswers((current) => ({ ...current, [item.id]: event.target.value }))}
                placeholder={item.hint}
                rows={4}
                className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-200"
              />
            </label>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-5">
          <Alert>{error}</Alert>
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" icon={ArrowLeft} onClick={onBack}>
          上一步
        </Button>
        <Button icon={loading ? LoaderCircle : Sparkles} onClick={onGenerate} disabled={loading || !questions.length}>
          {loading ? '生成中...' : '生成方案'}
        </Button>
      </div>
    </section>
  );
}

function List({ items, ordered = false }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag className={cn('space-y-2 text-sm leading-6 text-slate-600', ordered ? 'list-decimal pl-5' : '')}>
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className={ordered ? '' : 'flex gap-2'}>
          {!ordered && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />}
          <span>{item}</span>
        </li>
      ))}
    </Tag>
  );
}

function ResultCard({ title, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="font-bold text-slate-950">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function HistoryPanel({ historyItems, onRestore, onSave, savedStatus }) {
  return (
    <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4" />
          <h3 className="font-bold text-slate-950">本地历史记录</h3>
        </div>
        <Button variant="subtle" icon={Save} onClick={onSave}>
          保存到历史记录
        </Button>
      </div>
      {savedStatus && <Alert type="success">{savedStatus}</Alert>}
      {!historyItems.length ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
          <FileQuestion className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-900">暂无历史方案</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">点击保存后，可在这里恢复最近生成的 PRD。</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {historyItems.slice(0, 5).map((item) => (
            <button
              key={item.id}
              onClick={() => onRestore(item)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-slate-300 hover:bg-white"
            >
              <p className="line-clamp-2 text-sm font-semibold text-slate-900">{item.title}</p>
              <p className="mt-2 text-xs text-slate-500">{item.createdAt}</p>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}

function ResultPage({
  result,
  historyItems,
  onBack,
  onRegenerate,
  onCopy,
  onSaveHistory,
  onRestoreHistory,
  copyStatus,
  savedStatus,
  loading,
}) {
  if (!result) {
    return (
      <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-soft">
        <FileQuestion className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 font-semibold text-slate-950">还没有生成结果</p>
        <div className="mt-5">
          <Button icon={ArrowLeft} onClick={onBack}>
            返回澄清
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-6 rounded-3xl border border-slate-200 bg-slate-950 p-5 text-white shadow-soft sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-semibold text-teal-200">Step 3</p>
            <h2 className="mt-1 text-2xl font-bold">PRD 方案草稿</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              已生成结构化内容，可复制到文档、保存到历史记录，或返回继续修改。
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" icon={Copy} onClick={onCopy}>
              复制结果
            </Button>
            <Button variant="subtle" icon={loading ? LoaderCircle : RefreshCw} onClick={onRegenerate} disabled={loading}>
              {loading ? '重新生成中...' : '重新生成'}
            </Button>
            <Button variant="secondary" icon={ArrowLeft} onClick={onBack}>
              返回修改
            </Button>
          </div>
        </div>
        {copyStatus && (
          <div className="mt-4">
            <Alert type={copyStatus === '复制成功' ? 'success' : 'error'}>{copyStatus}</Alert>
          </div>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="grid gap-4 lg:grid-cols-2">
          <ResultCard title="需求摘要" icon={FileText}>
            <List items={result.summary} />
          </ResultCard>
          <ResultCard title="目标用户" icon={Users}>
            <List items={result.users} />
          </ResultCard>
          <ResultCard title="核心痛点" icon={Flame}>
            <List items={result.pain} />
          </ResultCard>
          <ResultCard title="功能模块列表" icon={Blocks}>
            <List items={result.modules} />
          </ResultCard>
          <ResultCard title="用户操作流程" icon={Route}>
            <List items={result.flow} ordered />
          </ResultCard>
          <ResultCard title="页面结构建议" icon={LayoutDashboard}>
            <List items={result.pages} />
          </ResultCard>
          <ResultCard title="PRD 草稿" icon={FileText}>
            <List items={result.prd} />
          </ResultCard>
          <ResultCard title="验收标准" icon={BadgeCheck}>
            <List items={result.acceptance} />
          </ResultCard>
          <ResultCard title="风险点" icon={TriangleAlert}>
            <List items={result.risks} />
          </ResultCard>
          <ResultCard title="后续优化建议" icon={Rocket}>
            <List items={result.nextSteps} />
          </ResultCard>
        </div>

        <HistoryPanel
          historyItems={historyItems}
          onRestore={onRestoreHistory}
          onSave={onSaveHistory}
          savedStatus={savedStatus}
        />
      </div>
    </section>
  );
}

export default function App() {
  const savedDraft = useMemo(() => safeParse(localStorage.getItem(DRAFT_KEY), null), []);
  const [step, setStep] = useState(savedDraft?.step ?? 0);
  const [form, setForm] = useState(savedDraft?.form ?? initialForm);
  const [questions, setQuestions] = useState(savedDraft?.questions ?? []);
  const [answers, setAnswers] = useState(savedDraft?.answers ?? {});
  const [result, setResult] = useState(savedDraft?.result ?? null);
  const [regenerateCount, setRegenerateCount] = useState(savedDraft?.regenerateCount ?? 0);
  const [historyItems, setHistoryItems] = useState(() => safeParse(localStorage.getItem(HISTORY_KEY), []));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [savedStatus, setSavedStatus] = useState('');

  useEffect(() => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ step, form, questions, answers, result, regenerateCount }),
    );
  }, [step, form, questions, answers, result, regenerateCount]);

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyItems));
  }, [historyItems]);

  function validateForm() {
    const missing = Object.entries({
      idea: '产品想法',
      users: '目标用户',
      scenario: '使用场景',
      problem: '希望解决的问题',
    })
      .filter(([key]) => !form[key].trim())
      .map(([, label]) => label);

    if (missing.length) {
      setError(`请先填写：${missing.join('、')}。`);
      return false;
    }
    setError('');
    return true;
  }

  function startClarify() {
    if (!validateForm()) return;
    setLoading(true);
    setCopyStatus('');
    setSavedStatus('');
    window.setTimeout(() => {
      setQuestions(makeClarifyingQuestions(form));
      setStep(2);
      setLoading(false);
    }, 420);
  }

  function generatePlan(regenerating = false) {
    if (!questions.length) {
      setError('请先生成澄清问题。');
      return;
    }

    setLoading(true);
    setError('');
    setCopyStatus('');
    setSavedStatus('');
    window.setTimeout(() => {
      const nextCount = regenerating ? regenerateCount + 1 : regenerateCount;
      setRegenerateCount(nextCount);
      setResult(buildResult(form, questions, answers, nextCount));
      setStep(3);
      setLoading(false);
    }, regenerating ? 560 : 720);
  }

  async function copyResult() {
    if (!result) return;
    const markdown = resultToMarkdown(result);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyStatus('复制成功');
    } catch {
      const temp = document.createElement('textarea');
      temp.value = markdown;
      document.body.appendChild(temp);
      temp.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(temp);
      setCopyStatus(ok ? '复制成功' : '复制失败，请手动选择内容复制');
    }
    window.setTimeout(() => setCopyStatus(''), 2400);
  }

  function saveToHistory() {
    if (!result) return;
    const record = {
      ...result,
      id: `${Date.now()}`,
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      form,
      answers,
      questions,
      regenerateCount,
    };
    setHistoryItems((current) => [record, ...current.filter((item) => item.title !== record.title)].slice(0, 8));
    setSavedStatus('已保存到本地历史记录');
    window.setTimeout(() => setSavedStatus(''), 2400);
  }

  function restoreHistory(record) {
    setForm(record.form || initialForm);
    setAnswers(record.answers || {});
    setQuestions(record.questions || makeClarifyingQuestions(record.form || initialForm));
    setResult(record);
    setRegenerateCount(record.regenerateCount || 0);
    setStep(3);
    setSavedStatus('已恢复历史方案');
    window.setTimeout(() => setSavedStatus(''), 2400);
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY);
    setStep(0);
    setForm(initialForm);
    setQuestions([]);
    setAnswers({});
    setResult(null);
    setRegenerateCount(0);
    setError('');
    setCopyStatus('');
    setSavedStatus('');
  }

  return (
    <AppShell step={step}>
      {step === 0 && <HomePage onStart={() => setStep(1)} />}
      {step === 1 && (
        <InputPage
          form={form}
          setForm={setForm}
          onClarify={startClarify}
          onClearDraft={clearDraft}
          error={error}
          loading={loading}
        />
      )}
      {step === 2 && (
        <ClarifyPage
          questions={questions}
          answers={answers}
          setAnswers={setAnswers}
          onBack={() => {
            setError('');
            setStep(1);
          }}
          onGenerate={() => generatePlan(false)}
          error={error}
          loading={loading}
        />
      )}
      {step === 3 && (
        <ResultPage
          result={result}
          historyItems={historyItems}
          onBack={() => setStep(2)}
          onRegenerate={() => generatePlan(true)}
          onCopy={copyResult}
          onSaveHistory={saveToHistory}
          onRestoreHistory={restoreHistory}
          copyStatus={copyStatus}
          savedStatus={savedStatus}
          loading={loading}
        />
      )}
    </AppShell>
  );
}
