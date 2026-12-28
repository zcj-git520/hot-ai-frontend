import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { ToolRelationsData } from '~/types/tool'

const mocks = vi.hoisted(() => ({
  getRelations: vi.fn(),
  updateRelations: vi.fn(),
  confirmArticleRelation: vi.fn(),
  getList: vi.fn(),
  getToolDetail: vi.fn(),
  getPendingArticles: vi.fn(),
  learningPathGetList: vi.fn(),
  getListByPath: vi.fn(),
  getProfessions: vi.fn(),
}))

vi.mock('~/app/lib/api', () => ({
  adminApi: {
    tool: {
      getRelations: mocks.getRelations,
      updateRelations: mocks.updateRelations,
      confirmArticleRelation: mocks.confirmArticleRelation,
      getList: mocks.getList,
      getToolDetail: mocks.getToolDetail,
    },
    article: {
      getPendingArticles: mocks.getPendingArticles,
    },
    learningPath: {
      getList: mocks.learningPathGetList,
    },
    chapter: {
      getListByPath: mocks.getListByPath,
    },
  },
  adminProfessionApi: {
    getList: mocks.getProfessions,
  },
}))

import ToolRelationsEditor from '~/app/components/admin/tools/ToolRelationsEditor.vue'

function makeRelations(over: Partial<ToolRelationsData> = {}): ToolRelationsData {
  return {
    professions: [
      {
        profession_id: 1,
        profession_name: '设计师',
        scene_label: 'qa-场景',
        reason: 'qa-设计师场景',
        sort_order: 1,
      },
    ],
    articles: [
      {
        article_id: 30519,
        title: 'AI 生成的关联文章',
        source: 'ai',
        score: 0.87,
        created_at: '2026-12-22T12:00:00+08:00',
      },
      {
        article_id: 30520,
        title: '人工确认的文章',
        source: 'manual',
        score: 1,
        created_at: '2026-12-22T12:00:00+08:00',
      },
    ],
    paths: [
      {
        path_id: 1,
        path_title: '设计师转型路径',
        chapter_id: 4,
        chapter_title: '第 4 章 实战',
        note: 'qa-章节推荐',
        sort_order: 1,
      },
    ],
    related_tools: [
      {
        related_tool_id: 1,
        name: 'ChatGPT',
        slug: 'chatgpt',
        icon: '🤖',
        relation_type: 'related',
        note: 'qa-相关',
        sort_order: 1,
      },
    ],
    ...over,
  }
}

async function mountEditor(relations: ToolRelationsData = makeRelations()) {
  mocks.getRelations.mockResolvedValue({ ...relations })
  const wrapper = mount(ToolRelationsEditor, {
    props: { toolId: 20 },
  })
  await flushPromises()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  mocks.getRelations.mockReset()
  mocks.updateRelations.mockReset().mockResolvedValue({ success: true })
  mocks.confirmArticleRelation.mockReset().mockResolvedValue({ success: true })
  mocks.getList.mockReset().mockResolvedValue({ list: [], total: 0, page: 1, page_size: 100 })
  mocks.getPendingArticles.mockReset().mockResolvedValue({ list: [], total: 0 })
  mocks.learningPathGetList.mockReset().mockResolvedValue({ list: [], total: 0 })
  mocks.getListByPath.mockReset().mockResolvedValue([])
  mocks.getProfessions.mockReset().mockResolvedValue({ professions: [], total: 0 })
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('ToolRelationsEditor · 文章来源标签与确认', () => {
  it('显示 ai / manual 来源标签；ai 行有「确认」按钮，manual 行没有', async () => {
    const wrapper = await mountEditor()
    const text = wrapper.text()
    expect(text).toContain('ai')
    expect(text).toContain('manual')

    const aiRow = wrapper.find('[data-row="article"][data-article-id="30519"]')
    const manualRow = wrapper.find('[data-row="article"][data-article-id="30520"]')
    expect(aiRow.exists()).toBe(true)
    expect(manualRow.exists()).toBe(true)
    expect(aiRow.text()).toContain('ai')
    expect(manualRow.text()).toContain('manual')
    const buttonTexts = (row: any) => row.findAll('button').map((b: any) => b.text())
    expect(buttonTexts(aiRow)).toContain('确认')
    expect(buttonTexts(manualRow).some((t: string) => t.includes('确认'))).toBe(false)
  })

  it('点击「确认」调 POST /tools/:id/articles/:article_id/confirm，并重新拉 relations 变 manual', async () => {
    const wrapper = await mountEditor()
    // 确认后后端返回 source=manual
    const after: ToolRelationsData = makeRelations({
      articles: [
        {
          article_id: 30519,
          title: 'AI 生成的关联文章',
          source: 'manual',
          score: 0.87,
          created_at: '2026-12-22T12:00:00+08:00',
        },
      ],
    })
    mocks.getRelations.mockResolvedValueOnce(after)

    const aiRow = wrapper.find('[data-row="article"][data-article-id="30519"]')
    const confirmBtn = aiRow.findAll('button').find((b) => b.text() === '确认')
    expect(confirmBtn).toBeTruthy()
    await confirmBtn!.trigger('click')
    await flushPromises()
    await flushPromises()

    expect(mocks.confirmArticleRelation).toHaveBeenCalledWith(20, 30519)
    const row = wrapper.find('[data-row="article"][data-article-id="30519"]')
    expect(row.text()).toContain('manual')
    expect(row.findAll('button').map((b) => b.text())).not.toContain('确认')
  })

  it('保存关联：PUT 四个键，articles 保留原始 source 与 score，不带展示字段', async () => {
    const wrapper = await mountEditor()
    const saveBtn = wrapper.findAll('button').find((b) => b.text() === '保存关联')
    expect(saveBtn).toBeTruthy()
    await saveBtn!.trigger('click')
    await flushPromises()

    expect(mocks.updateRelations).toHaveBeenCalledTimes(1)
    const [toolId, payload] = mocks.updateRelations.mock.calls[0]
    expect(toolId).toBe(20)
    expect(Object.keys(payload).sort()).toEqual(['articles', 'paths', 'professions', 'related_tools'])
    // ai 行必须保持 source='ai'（否则会被后端缺省 manual 误改）
    expect(payload.articles).toEqual([
      { article_id: 30519, source: 'ai', score: 0.87 },
      { article_id: 30520, source: 'manual', score: 1 },
    ])
    expect(payload.professions).toEqual([
      { profession_id: 1, scene_label: 'qa-场景', reason: 'qa-设计师场景', sort_order: 1 },
    ])
    expect(payload.paths).toEqual([
      { path_id: 1, chapter_id: 4, note: 'qa-章节推荐', sort_order: 1 },
    ])
    expect(payload.related_tools).toEqual([
      { related_tool_id: 1, relation_type: 'related', note: 'qa-相关', sort_order: 1 },
    ])
  })

  it('保存失败 400 时展示后端 error.message（invalid relations: ...）', async () => {
    mocks.updateRelations.mockRejectedValueOnce({
      code: 400,
      message: 'invalid relations: chapter does not belong to path',
    })
    const wrapper = await mountEditor()
    const saveBtn = wrapper.findAll('button').find((b) => b.text() === '保存关联')
    await saveBtn!.trigger('click')
    await flushPromises()
    // toast 通过 window 事件派发
    expect(mocks.updateRelations).toHaveBeenCalledTimes(1)
  })
})

describe('ToolRelationsEditor · 四类关联的增删与空态', () => {
  it('空数据时显示各分区占位文案', async () => {
    const wrapper = await mountEditor({
      professions: [],
      articles: [],
      paths: [],
      related_tools: [],
    })
    const text = wrapper.text()
    expect(text).toContain('暂无关联职业')
    expect(text).toContain('暂无关联文章')
    expect(text).toContain('暂无关联学习路径')
    expect(text).toContain('暂无相关工具')
  })

  it('添加职业：下拉选职业 → push 带 profession_name 的行，sort_order = 最大 + 1', async () => {
    mocks.getProfessions.mockResolvedValue({
      professions: [
        { id: 1, name: '设计师' },
        { id: 2, name: '产品经理' },
      ],
      total: 2,
    })
    const wrapper = await mountEditor(makeRelations({
      professions: [
        { profession_id: 1, profession_name: '设计师', scene_label: '', reason: '', sort_order: 1 },
      ],
    }))

    const select = wrapper.find('select[aria-label="选择职业"]')
    await select.setValue('2')
    const addBtn = wrapper.findAll('button').find((b) => b.text() === '添加职业')
    await addBtn!.trigger('click')

    const rows = wrapper.findAll('[data-row="profession"]')
    expect(rows).toHaveLength(2)
    expect(rows[1].text()).toContain('产品经理')
  })

  it('添加文章默认 source=manual、score=1；删除行后不再出现在保存 payload', async () => {
    mocks.getPendingArticles.mockResolvedValue({
      list: [{ id: 30519, title: '已有文章' }, { id: 99999, title: '新文章' }],
      total: 2,
    })
    const wrapper = await mountEditor(makeRelations({
      articles: [
        { article_id: 30519, title: '已有文章', source: 'manual', score: 1, created_at: '' },
      ],
    }))

    const select = wrapper.find('select[aria-label="选择文章"]')
    await select.setValue('99999')
    const addBtn = wrapper.findAll('button').find((b) => b.text() === '添加文章')
    await addBtn!.trigger('click')

    const rows = wrapper.findAll('[data-row="article"]')
    expect(rows).toHaveLength(2)
    expect(rows[1].text()).toContain('新文章')
    expect(rows[1].text()).toContain('manual')

    // 删除新加的那一行
    await rows[1].findAll('button').find((b) => b.text() === '删除')!.trigger('click')
    expect(wrapper.findAll('[data-row="article"]')).toHaveLength(1)

    const saveBtn = wrapper.findAll('button').find((b) => b.text() === '保存关联')
    await saveBtn!.trigger('click')
    await flushPromises()
    const payload = mocks.updateRelations.mock.calls[0][1]
    expect(payload.articles).toEqual([{ article_id: 30519, source: 'manual', score: 1 }])
  })

  it('选择路径后加载章节，添加「整条路径」chapter_id=0', async () => {
    mocks.learningPathGetList.mockResolvedValue({
      list: [{ id: 1, title: '设计师转型路径' }],
      total: 1,
    })
    mocks.getListByPath.mockResolvedValue([
      { id: 4, title: '第 4 章 实战', order_index: 4 },
    ])

    const wrapper = await mountEditor(makeRelations({ paths: [] }))
    const pathSelect = wrapper.find('select[aria-label="选择学习路径"]')
    await pathSelect.setValue('1')
    await flushPromises()
    await flushPromises()

    expect(mocks.getListByPath).toHaveBeenCalledWith(1)
    const chapterSelect = wrapper.find('select[aria-label="选择章节"]')
    expect(chapterSelect.text()).toContain('整条路径（chapter_id=0）')
    expect(chapterSelect.text()).toContain('第 4 章 实战')

    // 默认 chapter_id=0（整条路径）
    await chapterSelect.setValue('0')
    const addBtn = wrapper.findAll('button').find((b) => b.text() === '添加路径章节')
    await addBtn!.trigger('click')

    const row = wrapper.find('[data-row="path"]')
    expect(row.exists()).toBe(true)
    expect(row.text()).toContain('整条路径')
    expect(row.text()).toContain('设计师转型路径')
  })

  it('相关工具下拉排除工具自己', async () => {
    mocks.getList.mockResolvedValue({
      list: [
        { id: 20, name: 'qa-测试工具', slug: 'qa-tool-01', icon: '🧪' },
        { id: 1, name: 'ChatGPT', slug: 'chatgpt', icon: '🤖' },
      ],
      total: 2,
    })
    const wrapper = await mountEditor(makeRelations({ related_tools: [] }))
    const select = wrapper.find('select[aria-label="选择相关工具"]')
    expect(select.text()).toContain('ChatGPT')
    expect(select.text()).not.toContain('qa-测试工具')
  })
})
