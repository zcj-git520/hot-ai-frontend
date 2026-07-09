// 后台全局统计：sidebar 角标 + dashboard 卡片共享同一份数据
import { ref } from 'vue'
import { adminApi, articleApi } from '~/app/lib/api'

const stats = ref({
  courses: 0,
  tools: 0,
  articles: 0,
  professions: 0,
})
const pending = ref({
  tools: 0,
  articles: 0,
})
let inFlight: Promise<void> | null = null

async function load() {
  // 防止并发触发重复请求
  if (inFlight) return inFlight
  inFlight = (async () => {
    try {
      const results = await Promise.allSettled([
        adminApi.learningPath.getList({ pageSize: 1 }),
        adminApi.tool.getPendingTools({ pageSize: 1 }).catch(() => ({ total: 0 })),
        articleApi.getList({ pageSize: 1 }).catch(() => ({ total: 0 })),
        // profession 没有现成 list 统计，保留旧 fallback
        Promise.resolve({ total: 0 }),
      ])
      stats.value = {
        courses: results[0].status === 'fulfilled' ? results[0].value?.total || 0 : 0,
        tools: results[1].status === 'fulfilled' ? results[1].value?.total || 0 : 0,
        articles: results[2].status === 'fulfilled' ? results[2].value?.total || 0 : 0,
        professions: 0,
      }
      pending.value = {
        tools: results[1].status === 'fulfilled' ? results[1].value?.total || 0 : 0,
        articles: 0,
      }
    } catch {
      // 静默失败
    } finally {
      inFlight = null
    }
  })()
  return inFlight
}

export function useAdminStats() {
  return { stats, pending, refresh: load }
}
