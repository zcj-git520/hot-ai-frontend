<template>
  <section id="push-settings" class="border-t-2 border-ink pt-6 scroll-mt-24" data-testid="push-settings">
    <div class="flex items-center gap-3 mb-3">
      <span class="font-serif font-black text-seal text-[1.4rem] leading-none tracking-[0.04em]">肆</span>
      <h3 class="font-serif font-bold text-[18px] tracking-[0.06em]">推送订阅</h3>
    </div>

    <p class="-mt-1 mb-5 font-serif text-[14px] text-ink-mute">
      新文章发布时，我们按你选的方式通知你。默认都不开 —— 随时可以在这里关掉。
    </p>

    <div v-if="loadError" class="mb-4 border-l-[2px] border-vermillion bg-paper-deep pl-4 py-3 pr-4">
      <p class="font-serif text-[13.5px] text-vermillion">{{ loadError }}</p>
    </div>

    <div class="space-y-6">
      <!-- 站内通知（新文章） -->
      <div class="flex items-start justify-between gap-6">
        <div class="min-w-0">
          <label for="push-new-content" class="font-serif font-bold text-[15px] text-ink cursor-pointer">
            站内通知（新文章）
          </label>
          <p class="mt-1 font-serif text-[13px] leading-[1.75] text-ink-mute">
            收到新文章时在站内铃铛提醒，不发邮件。
          </p>
        </div>

        <button
          id="push-new-content"
          type="button"
          role="switch"
          :aria-checked="settings.new_content"
          :disabled="saving"
          class="push-switch shrink-0 mt-1"
          :class="{ 'is-on': settings.new_content, 'is-disabled': saving }"
          data-testid="push-new-content-switch"
          @click="toggle('new_content')"
        >
          <span class="push-switch__knob" aria-hidden="true"></span>
          <span class="push-switch__label">{{ settings.new_content ? '已开启' : '未开启' }}</span>
        </button>
      </div>

      <!-- 每日汇总 -->
      <div class="flex items-start justify-between gap-6">
        <div class="min-w-0">
          <label for="push-daily-digest" class="font-serif font-bold text-[15px] text-ink cursor-pointer">
            每日汇总 · 每天 09:00 送达
          </label>
          <p class="mt-1 font-serif text-[13px] leading-[1.75] text-ink-mute">
            每天早上，把前一天新收录的文章汇总成一封邮件寄给你。
            <span class="text-ink-faint">{{ userEmail || '（登录邮箱）' }}</span>
          </p>
        </div>

        <button
          id="push-daily-digest"
          type="button"
          role="switch"
          :aria-checked="settings.daily_digest"
          :disabled="saving"
          class="push-switch shrink-0 mt-1"
          :class="{ 'is-on': settings.daily_digest, 'is-disabled': saving }"
          data-testid="push-daily-digest-switch"
          @click="toggle('daily_digest')"
        >
          <span class="push-switch__knob" aria-hidden="true"></span>
          <span class="push-switch__label">{{ settings.daily_digest ? '已开启' : '未开启' }}</span>
        </button>
      </div>

      <p v-if="saveError" class="font-serif text-[13px] text-vermillion">{{ saveError }}</p>
      <p class="font-serif text-[12.5px] text-ink-faint">
        站内通知（右上角铃铛）随时可看；邮件每天最多一封，就是上面这份每日汇总。
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { userApi } from '~/app/lib/api'
import { useToast } from '~/composables/useToast'
import type { EmailNotificationSettings } from '~/app/types/notification'
import { buildEmailNotificationPayload } from '~/app/lib/emailNotificationState'

/**
 * 账户页「推送订阅」开关。
 *
 * 复用已有偏好字段 `users.preferences.email_notifications`（GET/PUT /api/user/profile、/api/user/preferences）。
 * 后端 `UpdateUserPreferences` 对 `email_notifications` 是**逐字段合并**
 * （hot-ai-backend/internal/service/user_service.go：请求结构 `EmailNotificationUpdate`，
 *  字段都是 `*bool`，`nil` = 本次不修改、非 nil = 显式改成该值）：
 * **只有显式传了的字段才写库，缺席 = 不修改**。
 *
 * 当前通道（后端 12-30 改造后）：
 * - `daily_digest`（每日汇总）：每天 09:00 送达前一天的文章 —— **每天最多一封**。
 * - `new_content`：改成**只管站内通知**（铃铛提醒），不再发邮件；字段名保留，后端兼容。
 * - `system_update`：原样回传。
 * - `weekly_digest`：周报 timer 已停用，前端**不再提供开关**。
 *   ⇒ 读取时兼容：`daily_digest` 缺失就回退读 `weekly_digest`（存量用户不被静默关掉）。
 *   ⇒ 写入时：`weekly_digest` 原值若为 true 就原样回传，若为 false 就**干脆缺席** ——
 *     绝不能显式写 `false`，否则会触发后端「显式 false → 写退订记录」的联动，
 *     凭空给用户记一条退订。
 *
 * 纯函数见 `app/lib/emailNotificationState.ts` —— 那是后端逐字段合并语义的**本地镜像**，
 * 用于前端侧防回归断言（单测见 `tests/unit/emailNotificationState.test.ts`）。
 */
const { toastSuccess, toastError } = useToast()

const saving = ref(false)
const loadError = ref('')
const saveError = ref('')
const userEmail = ref('')

/** 开关的当前值（展示两个 + system_update / weekly_digest 原样回传） */
const settings = ref<EmailNotificationSettings>({
  system_update: false,
  new_content: false,
  weekly_digest: false,
  daily_digest: false,
})

/** 展示用的标题（toast 文案） */
const SWITCH_LABEL: Record<'new_content' | 'daily_digest', string> = {
  new_content: '站内通知（新文章）',
  daily_digest: '每日汇总',
}

const readSettings = (prefs: any): EmailNotificationSettings => {
  const raw = prefs?.email_notifications || prefs?.emailNotifications || {}
  return {
    system_update: raw.system_update === true,
    new_content: raw.new_content === true,
    // 周报通道已停用，但原值要留着原样回传
    weekly_digest: raw.weekly_digest === true,
    // 读兼容：daily_digest 缺失时回退读 weekly_digest（存量用户不能被静默关掉）
    daily_digest: Boolean(raw.daily_digest ?? raw.weekly_digest ?? false),
  }
}

onMounted(async () => {
  try {
    const profile: any = await userApi.getProfile()
    const prefs = profile?.data?.preferences || profile?.preferences || {}
    settings.value = readSettings(prefs)
    userEmail.value = profile?.data?.email || profile?.email || ''
  } catch (e: any) {
    // 拉不到就按「默认关」展示，不报错阻塞页面
    loadError.value = e?.message || '订阅设置加载失败'
  }
})

const toggle = async (key: 'new_content' | 'daily_digest') => {
  if (saving.value) return
  const next = !settings.value[key]
  saving.value = true
  saveError.value = ''
  const prev = settings.value

  // 乐观更新
  settings.value = { ...prev, [key]: next }

  try {
    // 整块提交在用通道 —— 后端是逐字段合并（缺席 = 不修改），
    // 整块提交对合并与旧的整体赋值都成立，属于兼容写法。
    // weekly_digest 由 buildEmailNotificationPayload 处理：原值为 true 才回传，
    // 否则缺席 —— 绝不显式写 false，避免触发后端的退订联动。
    await userApi.updatePreferences({
      email_notifications: buildEmailNotificationPayload(prev, key, next),
    })
    toastSuccess(`${next ? '已开启' : '已关闭'}${SWITCH_LABEL[key]}`)
  } catch (e: any) {
    // 回滚
    settings.value = prev
    saveError.value = e?.message || '保存失败，请重试'
    toastError(saveError.value)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.push-switch {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.3rem 0.6rem 0.3rem 0.35rem;
  border: 1.5px solid var(--rule-soft);
  background: transparent;
  transition: border-color var(--t-fast) var(--ease), background var(--t-fast) var(--ease);
}
.push-switch:hover {
  border-color: var(--ink);
}
.push-switch.is-on {
  border-color: var(--vermillion);
  background: rgba(181, 32, 42, 0.06);
}
.push-switch.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.push-switch__knob {
  position: relative;
  display: inline-block;
  width: 2.1rem;
  height: 1rem;
  border: 1.5px solid var(--rule);
  border-radius: 999px;
  background: var(--paper-deep);
  transition: background var(--t-med) var(--ease), border-color var(--t-med) var(--ease);
}
.push-switch__knob::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 2px;
  transform: translateY(-50%);
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 999px;
  background: var(--ink-mute);
  transition: transform var(--t-med) var(--ease), background var(--t-med) var(--ease);
}
.push-switch.is-on .push-switch__knob {
  border-color: var(--vermillion);
  background: rgba(181, 32, 42, 0.12);
}
.push-switch.is-on .push-switch__knob::after {
  transform: translate(1rem, -50%);
  background: var(--vermillion);
}
.push-switch__label {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10.5px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-mute);
  white-space: nowrap;
}
.push-switch.is-on .push-switch__label {
  color: var(--vermillion);
}
</style>
