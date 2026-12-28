import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import type { AdminTool } from '~/types/tool'

const mocks = vi.hoisted(() => ({
  // adminApi.tool
  getToolDetail: vi.fn(),
  updateTool: vi.fn(),
  createTool: vi.fn(),
  deleteTool: vi.fn(),
  getRelations: vi.fn(),
  updateRelations: vi.fn(),
  confirmArticleRelation: vi.fn(),
  adminToolGetList: vi.fn(),
  approveTool: vi.fn(),
  rejectTool: vi.fn(),
  requestRevision: vi.fn(),
  setOnline: vi.fn(),
  setOffline: vi.fn(),
  // adminProfessionApi
  getProfessions: vi.fn(),
  // adminApi.article / learningPath / chapter
  getPendingArticles: vi.fn(),
  learningPathGetList: vi.fn(),
  getListByPath: vi.fn(),
  // toolApi（公开接口）
  getCategories: vi.fn(),
  toolGetList: vi.fn(),
  // nuxt
  navigateTo: vi.fn(),
}))

vi.mock('~/app/lib/api', () => ({
  adminApi: {
    tool: {
      getToolDetail: mocks.getToolDetail,
      updateTool: mocks.updateTool,
      createTool: mocks.createTool,
      deleteTool: mocks.deleteTool,
      getRelations: mocks.getRelations,
      updateRelations: mocks.updateRelations,
      confirmArticleRelation: mocks.confirmArticleRelation,
      getList: mocks.adminToolGetList,
      approveTool: mocks.approveTool,
      rejectTool: mocks.rejectTool,
      requestRevision: mocks.requestRevision,
      setOnline: mocks.setOnline,
      setOffline: mocks.setOffline,
    },
    article: { getPendingArticles: mocks.getPendingArticles },
    learningPath: { getList: mocks.learningPathGetList },
    chapter: { getListByPath: mocks.getListByPath },
  },
  adminProfessionApi: {
    getList: mocks.getProfessions,
  },
  toolApi: {
    getCategories: mocks.getCategories,
    getList: mocks.toolGetList,
  },
}))

import EditToolPage from '~/pages/admin/tools/[id].vue'
import NewToolPage from '~/pages/admin/tools/new.vue'

const NuxtLinkStub = {
  name: 'NuxtLink',
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}
const AdminPageHeaderStub = {
  name: 'AdminPageHeader',
  props: ['seal', 'kicker', 'title', 'subtitle'],
  template: '<header><h1>{{ title }}</h1><slot name="actions" /></header>',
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
  template: '<div v-if="modelValue" class="confirm-stub" />',
}

const STUBS = {
  NuxtLink: NuxtLinkStub,
  AdminPageHeader: AdminPageHeaderStub,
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
    hot_rank: 0,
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

const mountedWrappers: Array<{ unmount: () => void }> = []
const toastEvents: any[] = []
const onToast = (event: any) => toastEvents.push(event.detail)

function stubNuxt(route: any) {
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('navigateTo', mocks.navigateTo)
  vi.stubGlobal('definePageMeta', () => {})
}

async function mountEdit(query: Record<string, any> = {}) {
  const route = reactive({ path: '/admin/tools/20', params: { id: '20' }, query: { ...query } })
  stubNuxt(route)
  const wrapper = mount(EditToolPage, { global: { stubs: STUBS } })
  mountedWrappers.push(wrapper)
  await flushPromises()
  await flushPromises()
  await flushPromises()
  return wrapper
}

async function mountNew() {
  const route = reactive({ path: '/admin/tools/new', params: {}, query: {} })
  stubNuxt(route)
  const wrapper = mount(NewToolPage, { global: { stubs: STUBS } })
  mountedWrappers.push(wrapper)
  await flushPromises()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  Object.values(mocks).forEach((m) => m.mockReset())
  toastEvents.length = 0
  window.addEventListener('toast:add', onToast)

  mocks.getToolDetail.mockResolvedValue({ tool: makeAdminTool(), reviews: [] })
  mocks.updateTool.mockResolvedValue({ success: true })
  mocks.createTool.mockResolvedValue({ success: true, id: 99, tool: makeAdminTool({ id: 99 }) })
  mocks.getRelations.mockResolvedValue({
    professions: [],
    articles: [],
    paths: [],
    related_tools: [],
  })
  mocks.updateRelations.mockResolvedValue({ success: true })
  mocks.confirmArticleRelation.mockResolvedValue({ success: true })
  mocks.adminToolGetList.mockResolvedValue({ list: [], total: 0, page: 1, page_size: 100 })
  mocks.getProfessions.mockResolvedValue({ professions: [], total: 0 })
  mocks.getPendingArticles.mockResolvedValue({ list: [], total: 0 })
  mocks.learningPathGetList.mockResolvedValue({ list: [], total: 0 })
  mocks.getListByPath.mockResolvedValue([])
  mocks.getCategories.mockResolvedValue([
    { id: 1, name: '写作类', slug: 'writing', tool_count: 3 },
    { id: 2, name: '图像类', slug: 'image', tool_count: 2 },
  ])
  mocks.toolGetList.mockResolvedValue({
    list: [
      { id: 1, tags: ['大语言模型', '写作'], tag_slugs: ['llm', 'writing'] },
      { id: 2, tags: ['图像生成'], tag_slugs: ['image-gen'] },
    ],
    total: 2,
    page: 1,
    page_size: 50,
  })
})

afterEach(() => {
  while (mountedWrappers.length) mountedWrappers.pop()!.unmount()
  window.removeEventListener('toast:add', onToast)
  vi.unstubAllGlobals()
})

describe('Admin 工具编辑页 /admin/tools/:id', () => {
  it('渲染详情：category_name / official_url 链接 / submitted_by / revision_reason / reviews 中文动作 / 「暂无评测」', async () => {
    mocks.getToolDetail.mockResolvedValue({
      tool: makeAdminTool({
        revision_reason: 'qa-reject: 缺少价格明细',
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
      ],
    })
    const wrapper = await mountEdit()
    const text = wrapper.text()

    expect(text).toContain('qa-测试工具')
    expect(text).toContain('qa-tool-01')
    expect(text).toContain('写作类')
    expect(text).toContain('system')
    expect(text).toContain('qa-reject: 缺少价格明细')
    expect(text).toContain('审核拒绝')
    expect(text).toContain('大语言模型 / 写作')
    expect(text).toContain('llm / writing')
    expect(text).toContain('qa-测试工具 / qa-alias-1')
    expect(text).toContain('暂无评测')
    expect(text).not.toContain('undefined')
    expect(text).not.toContain('4.8')
    expect(text).not.toContain('2300')
    expect(text).not.toContain('15267')

    const officialLink = wrapper.find('a[href="https://example.com/qa"]')
    expect(officialLink.exists()).toBe(true)
    expect(officialLink.attributes('target')).toBe('_blank')
    const docLink = wrapper.find('a[href="https://example.com/qa/docs"]')
    expect(docLink.exists()).toBe(true)
  })

  it('编辑表单回填：aliases 输入框 / tag_slugs 多选 / use_cases / 分类下拉', async () => {
    const wrapper = await mountEdit()

    const aliases = wrapper.find('textarea[name="aliases"]')
    expect(aliases.exists()).toBe(true)
    expect((aliases.element as HTMLTextAreaElement).value).toBe('qa-测试工具\nqa-alias-1')

    const useCases = wrapper.find('textarea[name="use_cases"]')
    expect((useCases.element as HTMLTextAreaElement).value).toBe('qa-场景一\nqa-场景二')

    // 标签回填取 tool.tag_slugs（value=slug、文案=name）
    const checked = wrapper
      .findAll('input[name="tags"]')
      .filter((i) => (i.element as HTMLInputElement).checked)
      .map((i) => (i.element as HTMLInputElement).value)
      .sort()
    expect(checked).toEqual(['llm', 'writing'])
    expect(wrapper.text()).toContain('大语言模型')
    expect(wrapper.text()).toContain('写作')

    // 分类下拉来自公开 GET /api/tools/categories
    expect(mocks.getCategories).toHaveBeenCalledTimes(1)
    const categorySelect = wrapper.find('select[name="category_id"]')
    expect((categorySelect.element as HTMLSelectElement).value).toBe('1')
    expect(categorySelect.text()).toContain('写作类')
    expect(categorySelect.text()).toContain('图像类')

    // 标签候选来自 GET /api/tools?page_size=50
    expect(mocks.toolGetList).toHaveBeenCalledWith({ page: 1, pageSize: 50 })
  })

  it('保存：aliases 逗号分隔解析为 3 项数组，tags 传 slug 数组，更新成功后回填并提示「已保存」', async () => {
    const updated = makeAdminTool({ aliases: ['qa-测试工具', 'qa-alias-1', 'qa-alias-2'] })
    mocks.getToolDetail
      .mockResolvedValueOnce({ tool: makeAdminTool(), reviews: [] })
      .mockResolvedValue({ tool: updated, reviews: [] })

    const wrapper = await mountEdit()
    await wrapper.find('textarea[name="aliases"]').setValue('qa-测试工具,qa-alias-1,qa-alias-2')

    const saveBtn = wrapper.findAll('button').find((b) => b.text() === '保存')
    expect(saveBtn).toBeTruthy()
    await saveBtn!.trigger('click')
    await flushPromises()
    await flushPromises()
    await flushPromises()

    expect(mocks.updateTool).toHaveBeenCalledTimes(1)
    const [id, payload] = mocks.updateTool.mock.calls[0]
    expect(id).toBe(20)
    expect(payload.aliases).toEqual(['qa-测试工具', 'qa-alias-1', 'qa-alias-2'])
    expect(payload.tags).toEqual(['llm', 'writing'])
    expect(payload.use_cases).toEqual(['qa-场景一', 'qa-场景二'])
    expect(payload.name).toBe('qa-测试工具')
    expect(payload.slug).toBe('qa-tool-01')
    expect(payload.pricing_model).toBe('free')
    expect(payload.category_id).toBe(1)

    expect(toastEvents.some((t) => String(t?.message || '').includes('已保存'))).toBe(true)
    // 保存后重新拉 detail 回填
    expect(mocks.getToolDetail.mock.calls.length).toBeGreaterThanOrEqual(2)
    expect((wrapper.find('textarea[name="aliases"]').element as HTMLTextAreaElement).value).toBe(
      'qa-测试工具\nqa-alias-1\nqa-alias-2'
    )
  })

  it('保存 409 → 提示「slug 已存在」', async () => {
    mocks.updateTool.mockRejectedValueOnce({ code: 409, message: 'slug exists' })
    const wrapper = await mountEdit()
    const saveBtn = wrapper.findAll('button').find((b) => b.text() === '保存')
    await saveBtn!.trigger('click')
    await flushPromises()
    expect(toastEvents.some((t) => String(t?.message || '').includes('slug 已存在'))).toBe(true)
  })

  it('pricing 不是合法 JSON → 本地拦截，不发请求', async () => {
    const wrapper = await mountEdit()
    await wrapper.find('textarea[name="pricing"]').setValue('not-json')
    const saveBtn = wrapper.findAll('button').find((b) => b.text() === '保存')
    await saveBtn!.trigger('click')
    await flushPromises()
    expect(mocks.updateTool).not.toHaveBeenCalled()
    expect(
      toastEvents.some((t) => String(t?.message || '').includes('不是合法 JSON'))
    ).toBe(true)
  })
})

describe('Admin 新建工具页 /admin/tools/new', () => {
  it('默认值正确；提交调用 createTool 并用 data.id 跳转到 /admin/tools/:id', async () => {
    const wrapper = await mountNew()

    expect((wrapper.find('select[name="status"]').element as HTMLSelectElement).value).toBe('1')
    expect((wrapper.find('input[name="hot_rank"]').element as HTMLInputElement).value).toBe('0')
    expect((wrapper.find('select[name="difficulty"]').element as HTMLSelectElement).value).toBe(
      'beginner'
    )
    expect((wrapper.find('select[name="pricing_model"]').element as HTMLSelectElement).value).toBe(
      'freemium'
    )

    await wrapper.find('input[name="name"]').setValue('qa-新工具')
    await wrapper.find('input[name="slug"]').setValue('qa-new-01')
    await wrapper.find('textarea[name="aliases"]').setValue('别名一,别名二')

    const createBtn = wrapper.findAll('button').find((b) => b.text() === '创建工具')
    expect(createBtn).toBeTruthy()
    await createBtn!.trigger('click')
    await flushPromises()
    await flushPromises()

    expect(mocks.createTool).toHaveBeenCalledTimes(1)
    const payload = mocks.createTool.mock.calls[0][0]
    expect(payload).toMatchObject({
      name: 'qa-新工具',
      slug: 'qa-new-01',
      status: 1,
      difficulty: 'beginner',
      pricing_model: 'freemium',
      hot_rank: 0,
      pricing: '{}',
    })
    expect(payload.aliases).toEqual(['别名一', '别名二'])
    expect(mocks.navigateTo).toHaveBeenCalledWith('/admin/tools/99')
  })

  it('新建 409 → 提示「slug 已存在」，不跳转', async () => {
    mocks.createTool.mockRejectedValueOnce({ code: 409, message: 'slug exists' })
    const wrapper = await mountNew()
    await wrapper.find('input[name="name"]').setValue('qa-重复')
    await wrapper.find('input[name="slug"]').setValue('qa-tool-01')
    await wrapper.findAll('button').find((b) => b.text() === '创建工具')!.trigger('click')
    await flushPromises()
    expect(mocks.navigateTo).not.toHaveBeenCalled()
    expect(toastEvents.some((t) => String(t?.message || '').includes('slug 已存在'))).toBe(true)
  })
})
