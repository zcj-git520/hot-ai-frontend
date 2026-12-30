<template>
  <div ref="rootRef" class="relative">
    <button
      type="button"
      class="notification-bell"
      :aria-label="unreadCount > 0 ? `通知，${unreadCount} 条未读` : '通知'"
      :aria-expanded="open"
      data-testid="notification-bell"
      @click="toggle"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
      <span
        v-if="unreadCount > 0"
        class="notification-bell__dot"
        :data-count="unreadCount"
        aria-hidden="true"
      >{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
    </button>

    <!-- 下拉面板 -->
    <div
      v-if="open"
      class="notification-panel"
      role="dialog"
      aria-label="通知列表"
      data-testid="notification-panel"
    >
      <div class="flex items-center justify-between px-4 py-3 border-b border-rule-soft">
        <span class="font-serif font-bold text-[14px] tracking-[0.06em]">通 知</span>
        <div class="flex items-center gap-3">
          <button
            v-if="unreadCount > 0"
            type="button"
            class="text-[11px] font-mono tracking-[0.14em] uppercase text-ink-mute hover:text-vermillion underline-draw"
            @click="onMarkAllRead"
          >
            全部已读
          </button>
          <NuxtLink
            to="/notifications"
            class="text-[11px] font-mono tracking-[0.14em] uppercase text-ink-mute hover:text-ink underline-draw"
            @click="open = false"
          >
            全部通知
          </NuxtLink>
        </div>
      </div>

      <div class="notification-panel__body">
        <p v-if="loading" class="notification-panel__empty">正在取通知…</p>

        <p v-else-if="error" class="notification-panel__empty">{{ error }}</p>

        <p v-else-if="!items.length" class="notification-panel__empty">
          暂无通知。
        </p>

        <ul v-else class="divide-y divide-rule-faint">
          <li v-for="item in items" :key="item.id">
            <button
              type="button"
              class="notification-item w-full text-left"
              :class="{ 'is-unread': !item.is_read }"
              :data-notification-id="item.id"
              @click="onItemClick(item)"
            >
              <span class="notification-item__title">{{ item.title }}</span>
              <span v-if="item.content" class="notification-item__content">{{ item.content }}</span>
              <span class="notification-item__time">{{ timeLabel(item) }}</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useNotifications } from '~/composables/useNotifications'
import { notificationLink, relativeTime } from '~/app/lib/notificationList'
import type { NotificationItem } from '~/app/types/notification'

/**
 * 顶部栏铃铛：未读红点 + 下拉通知列表（可点进文章）。
 * 契约见 hotAI/docs/article-push-plan.md §2.C / §4.10。
 */
const {
  unreadCount,
  loading,
  error,
  fetchList,
  markRead,
  markAllRead,
} = useNotifications()

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)
/** 下拉里只展示最近 8 条；列表本体由 /notifications 页自己持有 */
const items = ref<NotificationItem[]>([])

const toggle = async () => {
  open.value = !open.value
  if (open.value) {
    items.value = await fetchList({ page: 1, pageSize: 8 })
  }
}

const onItemClick = async (item: NotificationItem) => {
  // 本地先置已读（红点同步减一），失败由 composable 回滚计数
  items.value = items.value.map((x) =>
    String(x.id) === String(item.id) ? { ...x, is_read: true } : x,
  )
  void markRead(item)
  const link = notificationLink(item)
  if (link) {
    open.value = false
    await navigateTo(link)
  }
}

const onMarkAllRead = async () => {
  items.value = items.value.map((x) => ({ ...x, is_read: true }))
  await markAllRead()
}

const timeLabel = (item: NotificationItem) => {
  const rel = relativeTime(item.created_at)
  return rel || (item.is_read ? '已读' : '未读')
}

// 点击面板外关闭
const onDocumentClick = (e: MouseEvent) => {
  if (!open.value) return
  const el = rootRef.value
  if (el && !el.contains(e.target as Node)) {
    open.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick, true)
})
</script>

<style scoped>
.notification-bell {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1.5px solid var(--rule);
  color: var(--ink);
  background: transparent;
  transition: border-color var(--t-fast) var(--ease), color var(--t-fast) var(--ease);
}
.notification-bell:hover {
  border-color: var(--vermillion);
  color: var(--vermillion);
}
.notification-bell__dot {
  position: absolute;
  top: -0.4rem;
  right: -0.4rem;
  min-width: 1.05rem;
  height: 1.05rem;
  padding: 0 0.2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: var(--vermillion);
  color: var(--paper-soft);
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10px;
  line-height: 1;
}
.notification-panel {
  position: absolute;
  right: 0;
  top: calc(100% + 0.5rem);
  width: 20rem;
  max-width: calc(100vw - 2rem);
  background: var(--paper-soft);
  border: 1.5px solid var(--ink);
  box-shadow: 4px 4px 0 rgba(26, 23, 20, 0.12);
  z-index: 50;
}
.notification-panel__body {
  max-height: 22rem;
  overflow-y: auto;
}
.notification-panel__empty {
  padding: 1.5rem 1rem;
  text-align: center;
  font-family: 'Noto Serif SC', serif;
  font-size: 13.5px;
  color: var(--ink-mute);
}
.notification-item {
  display: block;
  padding: 0.75rem 1rem;
  transition: background var(--t-fast) var(--ease);
}
.notification-item:hover {
  background: var(--paper-deep);
}
.notification-item.is-unread {
  background: rgba(181, 32, 42, 0.05);
}
.notification-item__title {
  display: block;
  font-family: 'Noto Serif SC', serif;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}
.notification-item.is-unread .notification-item__title::before {
  content: '';
  display: inline-block;
  width: 0.4rem;
  height: 0.4rem;
  margin-right: 0.4rem;
  border-radius: 999px;
  background: var(--vermillion);
  vertical-align: middle;
}
.notification-item__content {
  display: block;
  margin-top: 0.25rem;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--ink-mute);
}
.notification-item__time {
  display: block;
  margin-top: 0.3rem;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: var(--ink-faint);
}
</style>
