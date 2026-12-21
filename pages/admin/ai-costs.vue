<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { aiApi } from '~/app/lib/api'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})

// 成本报表端点要求 X-Costs-Token —— 令牌存在浏览器本地（不写进代码/构建产物）。
const TOKEN_KEY = 'ai_costs_token'

const token = ref('')
const date = ref('')
const loading = ref(false)
const error = ref('')
const report = ref<any>(null)
const days = ref<any[]>([])

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function fmt(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function today() {
  return fmt(new Date())
}

/** date 往前数 n 天（n=0 就是自己） */
function shiftDate(base: string, delta: number) {
  const [y, m, d] = base.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + delta)
  return fmt(dt)
}

function saveToken() {
  const t = token.value.trim()
  token.value = t
  try {
    localStorage.setItem(TOKEN_KEY, t)
  } catch (e) {
    // localStorage 不可用 —— 本页仍能看（token 还在内存里）
  }
  load()
}

/** 金额：cost_cents 是「分」 */
function yuan(cents: number | undefined | null) {
  const v = Number(cents || 0) / 100
  return `¥${v.toFixed(2)}`
}

function num(n: number | undefined | null) {
  return Number(n || 0).toLocaleString('zh-CN')
}

/** 占位用的「说不了话」状态文案 */
const noToken = computed(() => !token.value.trim())

async function load() {
  if (!token.value.trim()) {
    error.value = ''
    report.value = null
    return
  }
  loading.value = true
  error.value = ''
  try {
    const res: any = await aiApi.costs(date.value || today(), token.value.trim())
    report.value = res || null
    await loadDays()
  } catch (e: any) {
    report.value = null
    const status = e?.response?.status
    if (status === 403) {
      error.value = '令牌无效，或服务端没有配置 AI_COSTS_TOKEN（端点一律 403）。'
    } else if (status === 500) {
      error.value = 'AI 成本报表暂时不可用，请稍后再试。'
    } else {
      error.value = e?.message || '加载失败'
    }
  } finally {
    loading.value = false
  }
}

/** 近 7 天（按 date 往前数）—— 一条一天，拼成下面的明细表 */
async function loadDays() {
  const base = date.value || today()
  const dates = Array.from({ length: 7 }, (_, i) => shiftDate(base, -i))
  const rows = await Promise.all(
    dates.map(async (d) => {
      try {
        const r: any = await aiApi.costs(d, token.value.trim())
        return { date: d, ...(r || {}) }
      } catch (e) {
        return { date: d, failed: true }
      }
    }),
  )
  days.value = rows
}

function query() {
  load()
}

onMounted(() => {
  try {
    token.value = localStorage.getItem(TOKEN_KEY) || ''
  } catch (e) {
    // 忽略
  }
  date.value = today()
  if (!noToken.value) load()
})
</script>

<template>
  <div class="aic">
    <header class="aic__head">
      <div class="kicker kicker--mute">ADMIN · AI COST</div>
      <h1 class="headline headline--xl">AI 成本看板</h1>
      <p class="aic__sub">按天：调用次数 / token 用量 / 估算与失败 / 花费。</p>
    </header>

    <hr class="rule" />

    <div class="aic__toolbar">
      <label class="aic__lab" for="aic-date">日期</label>
      <input id="aic-date" v-model="date" type="date" class="aic__input" />
      <button type="button" class="btn btn--ink btn--sm" :disabled="loading" @click="query">
        查 看
      </button>

      <span class="aic__sep" />

      <label class="aic__lab" for="aic-token">X-Costs-Token</label>
      <input
        id="aic-token"
        v-model="token"
        type="password"
        class="aic__input aic__input--tok"
        placeholder="AI_COSTS_TOKEN 的值"
        autocomplete="off"
        @change="saveToken"
      />
      <button type="button" class="btn btn--ghost btn--sm" :disabled="loading" @click="saveToken">
        保 存 令 牌
      </button>
    </div>

    <p v-if="noToken" class="aic__hint">
      还没有令牌。把 agent 环境变量 <code>AI_COSTS_TOKEN</code> 的值填进上面那个框（只存在本浏览器里）。
    </p>

    <div v-if="loading" class="aic__state">加载中…</div>

    <div v-else-if="error" class="aic__state aic__state--err">
      <span>{{ error }}</span>
      <button type="button" class="btn btn--ghost btn--sm" @click="query">重 试</button>
    </div>

    <template v-else-if="report">
      <!-- 六个数字 -->
      <div class="aic__kpis">
        <div class="aic__kpi"><div class="aic__k">调用次数</div><div class="aic__v">{{ num(report.calls) }}</div><div class="aic__u">calls</div></div>
        <div class="aic__kpi"><div class="aic__k">输入 token</div><div class="aic__v">{{ num(report.input_tokens) }}</div><div class="aic__u">input_tokens</div></div>
        <div class="aic__kpi"><div class="aic__k">输出 token</div><div class="aic__v">{{ num(report.output_tokens) }}</div><div class="aic__u">output_tokens</div></div>
        <div class="aic__kpi"><div class="aic__k">估算调用</div><div class="aic__v">{{ num(report.estimated_calls) }}</div><div class="aic__u">estimated_calls</div></div>
        <div class="aic__kpi"><div class="aic__k">失败</div><div class="aic__v">{{ num(report.failed_calls) }}</div><div class="aic__u">failed_calls</div></div>
        <div class="aic__kpi"><div class="aic__k">花费</div><div class="aic__v">{{ yuan(report.cost_cents) }}</div><div class="aic__u">cost_cents = {{ report.cost_cents ?? 0 }}</div></div>
      </div>

      <!-- 两个标志分开说：用量是估的 / 单价没填 -->
      <div v-if="report.usage_estimated" class="aic__notice aic__notice--est">
        <b>用量是估算值</b> —— 其中 <b>{{ num(report.estimated_calls) }} / {{ num(report.calls) }}</b>
        次调用拿不到供应商的 usage（直通能力路径），数量是估的。
      </div>
      <div v-if="report.price_configured === false" class="aic__notice">
        <b>单价未配置</b>，金额恒为 ¥0 —— <b>这不代表免费</b>。去 <code>config.yml</code> 的
        <code>pricing</code> 节填上单价。
      </div>
      <p v-if="report.note" class="aic__note">{{ report.note }}</p>

      <!-- 近 7 天明细 -->
      <table class="aic__table">
        <thead>
          <tr>
            <th>日期</th>
            <th class="num">调用</th>
            <th class="num">输入 tok</th>
            <th class="num">输出 tok</th>
            <th class="num">估算</th>
            <th class="num">失败</th>
            <th class="num">花费</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="d in days" :key="d.date" :class="{ 'is-cur': d.date === date }">
            <td class="mono">{{ d.date }}</td>
            <template v-if="d.failed">
              <td colspan="6" class="aic__fail">— 取不到 —</td>
            </template>
            <template v-else>
              <td class="num">{{ num(d.calls) }}</td>
              <td class="num">{{ num(d.input_tokens) }}</td>
              <td class="num">{{ num(d.output_tokens) }}</td>
              <td class="num">{{ num(d.estimated_calls) }}</td>
              <td class="num">{{ num(d.failed_calls) }}</td>
              <td class="num">{{ yuan(d.cost_cents) }}</td>
            </template>
          </tr>
        </tbody>
      </table>
      <p class="aic__fnote">明细是按天聚合的（后端 daily() 给的就是这一组数）。</p>
    </template>
  </div>
</template>

<style scoped>
.aic { padding-bottom: 48px; }
.aic__head { padding-top: 8px; }
.aic__sub { margin-top: 8px; color: var(--ink-mute, #6B6155); font-size: 14px; }
.aic__toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 20px 0 6px; }
.aic__lab { font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 0.1em; color: var(--ink-mute, #6B6155); }
.aic__input { border: 1px solid var(--rule-soft, #C9C0B0); background: var(--paper-soft, #F7F1E0); padding: 4px 8px; font-size: 13px; }
.aic__input--tok { width: 18rem; font-family: 'IBM Plex Mono', monospace; }
.aic__sep { width: 1px; height: 22px; background: var(--rule-soft, #C9C0B0); margin: 0 6px; }
.aic__hint { font-size: 13px; color: var(--ink-mute, #6B6155); margin: 8px 0; }
.aic__state { padding: 32px 0; color: var(--ink-mute, #6B6155); font-size: 14px; }
.aic__state--err { display: flex; gap: 12px; align-items: center; color: var(--vermillion, #B5202A); }
.aic__kpis { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
@media (max-width: 1100px) { .aic__kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.aic__kpi { background: var(--paper-soft, #F7F1E0); border: 1px solid var(--rule-soft, #C9C0B0); padding: 12px 14px; }
.aic__k { font-size: 12px; color: var(--ink-mute, #6B6155); }
.aic__v { font-family: 'Noto Serif SC', serif; font-size: 26px; font-weight: 900; margin-top: 2px; }
.aic__u { font-size: 11px; color: var(--ink-faint, #9A8E7E); font-family: 'IBM Plex Mono', monospace; }
.aic__notice { margin: 14px 0 0; padding: 10px 14px; font-size: 13.5px; border: 1px solid var(--ochre, #A87326); background: #FBF4E4; color: var(--ink-soft, #2E2823); }
.aic__notice b { color: var(--ochre, #A87326); }
.aic__notice--est { border-color: #1F3147; background: #EEF0F4; }
.aic__notice--est b { color: #1F3147; }
.aic__note { font-size: 12.5px; color: var(--ink-mute, #6B6155); margin: 8px 0 0; }
.aic__table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 14px; }
.aic__table th, .aic__table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--rule-faint, #D9CDB0); }
.aic__table th { font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 0.08em; color: var(--ink-mute, #6B6155); font-weight: 500; }
.aic__table .num { text-align: right; font-family: 'IBM Plex Mono', monospace; }
.aic__table .mono { font-family: 'IBM Plex Mono', monospace; }
.aic__table .is-cur { background: var(--paper-soft, #F7F1E0); }
.aic__fail { color: var(--ink-faint, #9A8E7E); }
.aic__fnote { font-size: 11px; color: var(--ink-faint, #9A8E7E); margin-top: 10px; }
</style>
