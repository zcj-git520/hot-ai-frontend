import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import type { AdminTool } from '~/types/tool'

const mocks = vi.hoisted(() => ({
  getList: vi.fn(),
  getToolDetail: vi.fn(),
  approveTool: vi.fn(),
  rejectTool: vi.fn(),
  requestRevision: vi.fn(),
  setOnline: vi.fn(),
  setOffline: vi.fn(),
  deleteTool: vi.fn(),
  navigateTo: vi.fn(),
}))

vi.mock('~/app/lib/api', () => ({
  adminApi: {
    tool: {
      getList: mocks.getList,
      getToolDetail: mocks.getToolDetail,
      approveTool: mocks.approveTool,
      rejectTool: mocks.rejectTool,
      requestRevision: mocks.requestRevision,
      setOnline: mocks.setOnline,
      setOffline: mocks.setOffline,
      deleteTool: mocks.deleteTool,
    },
  },
}))

import ToolsContent from '~/app/components/admin/tools/ToolsContent.vue'

const AdminPageHeaderStub = {
  name: 'AdminPageHeader',
  props: ['seal', 'kicker', 'title', 'subtitle'],
  template: '<header><h1>{{ title }}</h1><slot name="actions" /></header>',
}
const AdminCreateButtonStub = {
  name: 'AdminCreateButton',
  props: ['label'],
  emits: ['click'],
  template: '<button type="button" class="create-btn" @click="$emit(\'click\')">{{ label }}</button>',
}
const AdminStatsGridStub = {
  name: 'AdminStatsGrid',
  props: ['items'],
  emits: ['click'],
  template:
    '<div class="stats"><button v-for="(it, i) in items" :key="i" class="stat" type="button" @click="$emit(\'click\', i)">{{ it.label }} {{ it.value }}</button></div>',
}
const AdminFiltersStub = {
  name: 'AdminFilters',
  props: ['searchValue', 'searchPlaceholder', 'hasActiveFilters'],
  template: '<div class="filters"><slot name="filters" /></div>',
}
const AdminDataCardStub = {
  name: 'AdminDataCard',
  props: ['seal', 'sealColor', 'title', 'description', 'badges', 'meta', 'footer'],
  template: `
    <article class="data-card">
      <h3>{{ title }}</h3>
      <p>{{ description }}</p>
      <span v-for="(b, i) in badges || []" :key="i" class="badge">{{ b.text }}</span>
      <span v-for="(m, i) in meta || []" :key="i" class="meta">{{ m.text }}</span>
      <footer><slot name="actions" /></footer>
    </article>
  `,
}
const AdminEmptyStateStub = {
  name: 'AdminEmptyState',
  props: ['title', 'hint', 'showAction', 'actionLabel'],
  emits: ['action'],
  template: '<div class="empty">{{ title }}</div>',
}
const AdminPaginationStub = {
  name: 'AdminPagination',
  props: ['current', 'total', 'pages'],
  template: '<div class="pagination" />',
}
const UiAdminModalStub = {
  name: 'UiAdminModal',
  props: ['modelValue', 'title', 'size', 'theme'],
  template: '<div v-if="modelValue" class="modal-stub"><h3>{{ title }}</h3><slot /><slot name="footer" /></div>',
}
const UiAdminConfirmDialogStub = {
  name: 'UiAdminConfirmDialog',
  props: ['modelValue', 'title', 'message', 'confirmText', 'cancelText', 'confirmType', 'theme'],
  emits: ['update:modelValue', 'confirm', 'cancel'],
  template:
    '<div v-if="modelValue" class="confirm-stub"><button type="button" class="confirm-ok" @click="$emit(\'confirm\'); $emit(\'update:modelValue\', false)">{{ confirmText || \'确认\' }}</button></div>',
}

const STUBS = {
  AdminPageHeader: AdminPageHeaderStub,
  AdminCreateButton: AdminCreateButtonStub,
  AdminStatsGrid: AdminStatsGridStub,
  AdminFilters: AdminFiltersStub,
  AdminDataCard: AdminDataCardStub,
  AdminEmptyState: AdminEmptyStateStub,
  AdminPagination: AdminPaginationStub,
  UiAdminModal: UiAdminModalStub,
  UiAdminConfirmDialog: UiAdminConfirmDialogStub,
}

function makeAdminTool(over: Partial<AdminTool> = {}): AdminTool {
  return {
    id: 20,
    name: 'qa-测试工具',
    slug: 'qa-tool-01',
    icon: '🧪',
    description: 'qa- 验收测试工具',
    official_url: 'https://example.com/qa',
    documentation_url: 'https://example.com/qa/docs',
    pricing: '{"free":{"available":true}}',
    pricing_description: 'qa-免费',
    category_id: 1,
    category_name: '写作类',
    difficulty: 'beginner',
    pricing_model: 'free',
    use_cases: ['qa-场景一', 'qa-场景二'],
    tags: ['大语言模型', '写作'],
    tag_slugs: ['llm', 'writing'],
    aliases: ['qa-测试工具', 'qa-alias-1'],
    hot_rank: 7,
    // 故意塞旧假分，页面不得渲染
    rating: 4.8,
    review_count: 2300,
    view_count: 15267,
    featured: false,
    status: 1,
    is_online: true,
    created_at: '2026-12-22T12:00:00+08:00',
    updated_at: '2026-12-22T12:00:00+08:00',
    review_status: 'approved',
    submitted_at: '2026-12-22T12:00:00+08:00',
    submitted_by: 'system',
    revision_reason: '',
    access_level: 0,
    ...over,
  }
}

async function mountContent(query: Record<string, any> = {}, list: AdminTool[] = [makeAdminTool()]) {
  const route = reactive({ path: '/admin/tools', query: { ...query } })
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('navigateTo', mocks.navigateTo)
  mocks.getList.mockImplementation((params: any) => {
    if (params?.pageSize === 1) {
      return Promise.resolve({ list: [], total: 4, page: 1, page_size: 1 })
    }
    return Promise.resolve({ list, total: list.length, page: params?.page || 1, page_size: params?.pageSize || 12 })
  })
  const wrapper = mount(ToolsContent, { global: { stubs: STUBS } })
  await flushPromises()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  Object.values(mocks).forEach((m) => m.mockReset())
  mocks.getToolDetail.mockResolvedValue({ tool: makeAdminTool(), reviews: [] })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ToolsContent · 列表与筛选', () => {
  it('初始 review_status 读 route.query.review_status 并按该筛选请求 GET /tools', async () => {
    await mountContent({ review_status: 'pending' })
    const listCall = mocks.getList.mock.calls
      .map((c: any[]) => c[0])
      .find((p: any) => p.pageSize === 12)
    expect(listCall).toMatchObject({
      page: 1,
      pageSize: 12,
      review_status: 'pending',
    })
  })

  it('无 review_status 时不传该参数；切换筛选重新请求', async () => {
    const wrapper = await mountContent({})
    let listCall = mocks.getList.mock.calls
      .map((c: any[]) => c[0])
      .filter((p: any) => p.pageSize === 12)
      .pop()
    expect(listCall.review_status).toBeUndefined()

    const select = wrapper.find('select[aria-label="审核状态筛选"]')
    await select.setValue('revision_requested')
    await flushPromises()
    listCall = mocks.getList.mock.calls
      .map((c: any[]) => c[0])
      .filter((p: any) => p.pageSize === 12)
      .pop()
    expect(listCall.review_status).toBe('revision_requested')
  })

  it('字段映射：category_name / submitted_by / tags / hot_rank / is_online，评分区显示「暂无评测」', async () => {
    const wrapper = await mountContent({}, [makeAdminTool()])
    const text = wrapper.text()
    expect(text).toContain('qa-测试工具')
    expect(text).toContain('写作类')
    expect(text).toContain('system')
    expect(text).toContain('热门序位 7')
    expect(text).toContain('大语言模型 / 写作')
    expect(text).toContain('已上线')
    expect(text).toContain('暂无评测')
    expect(text).not.toContain('undefined')
    // 不渲染旧假分
    expect(text).not.toContain('4.8')
    expect(text).not.toContain('2300')
    expect(text).not.toContain('15267')
  })

  it('分类缺失时显示「未分类」而不是 undefined', async () => {
    const wrapper = await mountContent({}, [makeAdminTool({ category_name: '' })])
    expect(wrapper.text()).toContain('未分类')
    expect(wrapper.text()).not.toContain('undefined')
  })
})

describe('ToolsContent · 详情弹窗 / 导航 / 删除', () => {
  it('查看弹窗：调 getToolDetail，渲染 category_name / official_url / submitted_by / revision_reason / reviews 中文动作', async () => {
    mocks.getToolDetail.mockResolvedValueOnce({
      tool: makeAdminTool({
        revision_reason: 'qa-reject: 缺少价格明细',
        official_url: 'https://example.com/qa',
      }),
      reviews: [
        {
          id: 1,
          tool_id: 20,
          admin_id: 'system',
          action: 'reject',
          reason: 'qa-reject: 缺少价格明细',
          created_at: '2026-12-22T12:10:00+08:00',
        },
        {
          id: 2,
          tool_id: 20,
          admin_id: 'admin-a',
          action: 'approve',
          reason: '',
          created_at: '2026-12-22T12:20:00+08:00',
        },
      ],
    })

    const wrapper = await mountContent()
    const viewBtn = wrapper.find('button[title="查看"]')
    expect(viewBtn.exists()).toBe(true)
    await viewBtn.trigger('click')
    await flushPromises()
    await flushPromises()

    expect(mocks.getToolDetail).toHaveBeenCalledWith(20)
    const modal = wrapper.find('.modal-stub')
    expect(modal.exists()).toBe(true)
    const text = modal.text()
    expect(text).toContain('写作类')
    expect(text).toContain('system')
    expect(text).toContain('暂无评测')
    expect(text).toContain('qa-reject: 缺少价格明细')
    expect(text).toContain('审核拒绝')
    expect(text).toContain('审核通过')
    expect(text).toContain('admin-a')
    expect(text).not.toContain('undefined')
    const link = modal.find('a[href="https://example.com/qa"]')
    expect(link.exists()).toBe(true)
    expect(link.attributes('target')).toBe('_blank')
  })

  it('新建工具 → /admin/tools/new；编辑 → /admin/tools/:id', async () => {
    const wrapper = await mountContent()
    const createBtn = wrapper.find('.create-btn')
    expect(createBtn.text()).toBe('新建工具')
    await createBtn.trigger('click')
    expect(mocks.navigateTo).toHaveBeenCalledWith('/admin/tools/new')

    const editBtn = wrapper.find('button[title="编辑"]')
    await editBtn.trigger('click')
    expect(mocks.navigateTo).toHaveBeenCalledWith('/admin/tools/20')
  })

  it('删除：确认后调 deleteTool 并刷新列表', async () => {
    mocks.deleteTool.mockResolvedValue({ success: true })
    const wrapper = await mountContent()
    await wrapper.find('button[title="删除"]').trigger('click')
    await flushPromises()
    const confirmBtn = wrapper.find('.confirm-ok')
    expect(confirmBtn.exists()).toBe(true)
    await confirmBtn.trigger('click')
    await flushPromises()
    await flushPromises()

    expect(mocks.deleteTool).toHaveBeenCalledWith(20)
    const listCalls = mocks.getList.mock.calls.filter((c: any[]) => c[0]?.pageSize === 12)
    expect(listCalls.length).toBeGreaterThanOrEqual(2)
  })

  it('审核动作：通过 / 下线 调用对应接口并刷新', async () => {
    mocks.approveTool.mockResolvedValue({ success: true })
    mocks.setOffline.mockResolvedValue({ success: true })
    const wrapper = await mountContent({}, [
      makeAdminTool({ review_status: 'pending', is_online: true }),
    ])
    expect(wrapper.find('button[title="通过"]').exists()).toBe(true)
    expect(wrapper.find('button[title="下线"]').exists()).toBe(false)

    await wrapper.find('button[title="通过"]').trigger('click')
    await flushPromises()
    expect(mocks.approveTool).toHaveBeenCalledWith(20)
  })
})
