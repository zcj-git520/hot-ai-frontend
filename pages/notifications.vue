<template>
  <div class="broadsheet">

    <!-- ============================================================
         顶部：报头
         ============================================================ -->
    <section class="pt-10 md:pt-14 pb-6">
      <div class="flex items-center gap-3 mb-3 anim-rise">
        <span class="seal-square seal-square--tilt-l">通 知</span>
        <span class="kicker kicker--ink">个 人 中 心 · NOTIFICATIONS</span>
      </div>
      <h1 class="headline headline--lg anim-rise anim-rise-1 text-balance">
        你的<em class="not-italic text-vermillion">来讯</em>，
        <br />一则不落
      </h1>
      <p class="deck mt-5 max-w-[36rem] text-pretty anim-rise anim-rise-2">
        新文章入库、订阅状态变更，都会在这里留下一条。
      </p>
    </section>

    <hr class="rule" />

    <!-- 操作条 -->
    <div class="flex flex-wrap items-center justify-between gap-4 py-5">
      <div class="flex items-center gap-4">
        <button
          type="button"
          class="text-[11px] font-mono tracking-[0.16em] uppercase underline-draw"
          :class="unreadOnly ? 'text-vermillion' : 'text-ink-mute hover:text-ink'"
          data-testid="filter-all"
          @click="unreadOnly = false"
        >
          全部
        </button>
        <span class="text-ink-faint text-[11px] font-mono">/</span>
        <button
          type="button"
          class="text-[11px] font-mono tracking-[0.16em] uppercase underline-draw"
          :class="unreadOnly ? 'text-vermillion' : 'text-ink-mute hover:text-ink'"
          data-testid="filter-unread"
          @click="unreadOnly = true"
        >
          未读
          <span v-if="unreadCount > 0" class="ml-1 text-vermillion">{{ unreadCount }}</span>
        </button>
      </div>

      <button
        v-if="unreadCount > 0"
        type="button"
        class="btn btn--ghost btn--sm"
        data-testid="mark-all-read"
        @click="onMarkAllRead"
      >
        全 部 已 读
      </button>
    </div>

    <hr class="rule-soft" />

    <div v-if="loading" class="py-16 text-center">
      <span class="seal-square seal-square--tilt-l">载</span>
      <p class="mt-5 font-serif italic text-ink-mute">正在取通知…</p>
    </div>

    <div v-else-if="error" class="my-8 border-l-[2px] border-vermillion bg-paper-deep pl-5 py-4 pr-5">
      <p class="font-serif text-[14px] text-ink">{{ error }}</p>
    </div>

    <div v-else-if="!items.length" class="py-16 text-center">
      <span class="seal-square seal-square--tilt-l">空</span>
      <p class="mt-5 font-serif italic text-ink-mute">
        {{ unreadOnly ? '没有未读通知。' : '还没有通知。' }}
      </p>
    </div>

    <ul v-else class="divide-y divide-rule-faint">
      <li v-for="item in items" :key="item.id" :data-notification-id="item.id">
        <button
          type="button"
          class="notification-row w-full text-left"
          :class="{ 'is-unread': !item.is_read }"
          @click="onItemClick(item)"
        >
          <span class="notification-row__mark" aria-hidden="true"></span>
          <span class="notification-row__main">
            <span class="notification-row__title">{{ item.title }}</span>
            <span v-if="item.content" class="notification-row__content">{{ item.content }}</span>
          </span>
          <span class="notification-row__time">{{ timeLabel(item) }}</span>
        </button>
      </li>
    </ul>

    <!-- 分页 -->
    <div v-if="total > pageSize" class="flex items-center justify-between gap-4 py-8">
      <button
        type="button"
        class="btn btn--ghost btn--sm disabled:opacity-40"
        :disabled="page <= 1"
        @click="goTo(page - 1)"
      >
        ← 上一 页
      </button>
      <span class="font-mono text-[11px] tracking-[0.16em] uppercase text-ink-mute">
        {{ page }} / {{ totalPages }}
      </span>
      <button
        type="button"
        class="btn btn--ghost btn--sm disabled:opacity-40"
        :disabled="page >= totalPages"
        @click="goTo(page + 1)"
      >
        下 一 页 →
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useNotifications } from '~/composables/useNotifications'
import { notificationLink, relativeTime } from '~/app/lib/notificationList'
import type { NotificationItem } from '~/app/types/notification'

/**
 * 站内通知列表页。契约见 hotAI/docs/article-push-plan.md §2.C / §4.4。
 */
definePageMeta({
  layout: 'default',
  middleware: 'auth',
})

const pageSize = 20

const { unreadCount, total, loading, error, fetchList, fetchUnreadCount, markRead, markAllRead } =
  useNotifications()

const page = ref(1)
const unreadOnly = ref(false)
/** 列表本体由本页持有（铃铛下拉是另一个视图，不能共用一份） */
const items = ref<NotificationItem[]>([])

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

const load = async () => {
  items.value = await fetchList({
    page: page.value,
    pageSize,
    unreadOnly: unreadOnly.value || undefined,
  })
  void fetchUnreadCount()
}

const goTo = async (p: number) => {
  if (p < 1 || p > totalPages.value) return
  page.value = p
  await load()
}

const onItemClick = async (item: NotificationItem) => {
  items.value = items.value.map((x) =>
    String(x.id) === String(item.id) ? { ...x, is_read: true } : x,
  )
  void markRead(item)
  const link = notificationLink(item)
  if (link) {
    await navigateTo(link)
  }
}

const onMarkAllRead = async () => {
  items.value = items.value.map((x) => ({ ...x, is_read: true }))
  await markAllRead()
  await load()
}

const timeLabel = (item: NotificationItem) => {
  const rel = relativeTime(item.created_at)
  return rel || (item.is_read ? '已读' : '未读')
}

onMounted(load)

watch(unreadOnly, async () => {
  page.value = 1
  await load()
})
</script>

<style scoped>
.notification-row {
  display: flex;
  align-items: flex-start;
  gap: 0.9rem;
  padding: 1.15rem 0.25rem;
  transition: background var(--t-fast) var(--ease);
}
.notification-row:hover {
  background: rgba(234, 223, 197, 0.45);
}
.notification-row__mark {
  flex: none;
  width: 0.5rem;
  height: 0.5rem;
  margin-top: 0.55rem;
  border-radius: 999px;
  border: 1.5px solid var(--rule-soft);
}
.notification-row.is-unread .notification-row__mark {
  background: var(--vermillion);
  border-color: var(--vermillion);
}
.notification-row__main {
  flex: 1 1 auto;
  min-width: 0;
}
.notification-row__title {
  display: block;
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
}
.notification-row.is-unread .notification-row__title {
  color: var(--vermillion);
}
.notification-row__content {
  display: block;
  margin-top: 0.3rem;
  font-family: 'Noto Serif SC', serif;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--ink-mute);
}
.notification-row__time {
  flex: none;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: var(--ink-faint);
  white-space: nowrap;
  padding-top: 0.2rem;
}
</style>
