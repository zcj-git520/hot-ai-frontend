/**
 * 滚到指定 id 的元素。
 *
 * 报头「订阅」入口指向 /profile#push-settings，而账户页的「推送订阅」区块要等
 * profile 接口回来才渲染 —— Nuxt 默认的 scrollBehavior 在那一刻还找不到元素，
 * 滚动会落空回页顶。所以这里自己补一次：找不到就每隔 100ms 重试，最多约 2s。
 */
export const scrollToHashTarget = (id: string, retries = 20, interval = 100) => {
  if (typeof document === 'undefined') return
  let tries = 0
  const attempt = () => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (tries++ < retries) setTimeout(attempt, interval)
  }
  attempt()
}
