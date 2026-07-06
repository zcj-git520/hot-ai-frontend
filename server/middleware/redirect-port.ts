// 直接访问 :3000 时 301 跳到 :80（nginx 代理入口）
// 仅对生产入口生效；本地开发 (localhost:3000) 不动
export default defineEventHandler((event) => {
  const host = event.node.req.headers.host || ''
  if (!host.endsWith(':3000')) return
  if (host.startsWith('localhost') || host.startsWith('127.')) return

  const cleanHost = host.slice(0, -':3000'.length)
  const proto =
    (event.node.req.headers['x-forwarded-proto'] as string) || 'http'
  const target = `${proto}://${cleanHost}${event.node.req.url || '/'}`
  return sendRedirect(event, target, 301)
})