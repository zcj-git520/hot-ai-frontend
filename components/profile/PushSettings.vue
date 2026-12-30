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
      <!-- 新文章邮件推送 -->
      <div class="flex items-start justify-between gap-6">
        <div class="min-w-0">
          <label for="push-new-content" class="font-serif font-bold text-[15px] text-ink cursor-pointer">
            新文章邮件推送
          </label>
          <p class="mt-1 font-serif text-[13px] leading-[1.75] text-ink-mute">
            有新文章入库时，发一封邮件到你的信箱。
            <span class="text-ink-faint">{{ userEmail || '（登录邮箱）' }}</span>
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

      <!-- 每周一周报 -->
      <div class="flex items-start justify-between gap-6">
        <div class="min-w-0">
          <label for="push-weekly-digest" class="font-serif font-bold text-[15px] text-ink cursor-pointer">
            每周一周报 · 每周一 09:00 送达
          </label>
          <p class="mt-1 font-serif text-[13px] leading-[1.75] text-ink-mute">
            每周一早上，把上周新收录的文章汇总成一封周报寄给你。
            <span class="text-ink-faint">{{ userEmail || '（登录邮箱）' }}</span>
          </p>
        </div>

        <button
          id="push-weekly-digest"
          type="button"
          role="switch"
          :aria-checked="settings.weekly_digest"
          :disabled="saving"
          class="push-switch shrink-0 mt-1"
          :class="{ 'is-on': settings.weekly_digest, 'is-disabled': saving }"
          data-testid="push-weekly-digest-switch"
          @click="toggle('weekly_digest')"
        >
          <span class="push-switch__knob" aria-hidden="true"></span>
          <span class="push-switch__label">{{ settings.weekly_digest ? '已开启' : '未开启' }}</span>
        </button>
      </div>

      <p v-if="saveError" class="font-serif text-[13px] text-vermillion">{{ saveError }}</p>
      <p class="font-serif text-[12.5px] text-ink-faint">
        站内通知（右上角铃铛）随时可看，不受邮件开关影响。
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
 * （internal/service/user_service.go）：三个字段都是 `*bool`，**只有显式传了的字段才写库，缺席 = 不修改**。
 * ⇒ 前端整块提交三个字段（被切换的那个取新值，其余两个原样回传）是**兼容写法**：
 *    对「逐字段合并」与旧的「整体赋值」两种后端语义都成立，不会再出现「缺字段被覆盖成 false」。
 */
const { toastSuccess, toastError } = useToast()

const saving = ref(false)
const loadError = ref('')
const saveError = ref('')
const userEmail = ref('')

/** 三个开关的当前值（展示两个 + system_update 原样回传） */
const settings = ref<EmailNotificationSettings>({
  system_update: false,
  new_content: false,
  weekly_digest: false,
})

/** 展示用的标题（toast 文案） */
const SWITCH_LABEL: Record<'new_content' | 'weekly_digest', string> = {
  new_content: '新文章邮件推送',
  weekly_digest: '每周一周报',
}

const readSettings = (prefs: any): EmailNotificationSettings => {
  const raw = prefs?.email_notifications || prefs?.emailNotifications || {}
  return {
    system_update: raw.system_update === true,
    new_content: raw.new_content === true,
    weekly_digest: raw.weekly_digest === true,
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

const toggle = async (key: 'new_content' | 'weekly_digest') => {
  if (saving.value) return
  const next = !settings.value[key]
  saving.value = true
  saveError.value = ''
  const prev = settings.value

  // 乐观更新
  settings.value = { ...prev, [key]: next }

  try {
    // 整块提交三个字段 —— 后端是逐字段合并（缺席 = 不修改），
    // 整块提交对合并与旧的整体赋值都成立，属于兼容写法。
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
