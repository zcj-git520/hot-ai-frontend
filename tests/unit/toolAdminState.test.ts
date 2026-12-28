import { describe, expect, it } from 'vitest'
import {
  RELATION_TYPE_OPTIONS,
  REVIEW_ACTION_LABEL,
  buildRelationsPayload,
  describeRelationsSaveError,
  describeToolSaveError,
  emptyToolFormState,
  formStateToPayload,
  formatAliasesInput,
  formatUseCasesInput,
  isValidPricingJson,
  nextSortOrder,
  normalizeRelations,
  parseAliasesInput,
  parseUseCasesInput,
  relationTypeLabel,
  reviewActionLabel,
  reviewStatusLabel,
  reviewStatusTone,
  toolToFormState,
} from '~/app/lib/toolAdminState'
import type { AdminTool, ToolRelationsData } from '~/types/tool'

function makeAdminTool(over: Partial<AdminTool> = {}): AdminTool {
  return {
    id: 20,
    name: 'qa-测试工具',
    slug: 'qa-tool-01',
    icon: '🧪',
    description: 'qa 描述',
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
    aliases: ['qa-测试工具', 'qa-test-tool'],
    hot_rank: 0,
    rating: 0,
    review_count: 0,
    view_count: 0,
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

describe('aliases 输入解析 / 回显', () => {
  it('按英文逗号、中文逗号、换行切分并 trim 去空', () => {
    expect(parseAliasesInput('qa-测试工具,qa-alias-1\nqa-alias-2，x')).toEqual([
      'qa-测试工具',
      'qa-alias-1',
      'qa-alias-2',
      'x',
    ])
    expect(parseAliasesInput('  a ,, b \r\n c ，')).toEqual(['a', 'b', 'c'])
    expect(parseAliasesInput('')).toEqual([])
    expect(parseAliasesInput(null)).toEqual([])
    expect(parseAliasesInput(undefined)).toEqual([])
  })

  it('formatAliasesInput 回显可被 parseAliasesInput 原样解析回来', () => {
    const list = ['qa-测试工具', 'qa-alias-1', 'qa-alias-2']
    const text = formatAliasesInput(list)
    expect(text).toBe('qa-测试工具\nqa-alias-1\nqa-alias-2')
    expect(parseAliasesInput(text)).toEqual(list)
    expect(formatAliasesInput(null)).toBe('')
    expect(formatAliasesInput([])).toBe('')
  })
})

describe('use_cases 输入解析 / 回显', () => {
  it('和 aliases 同口径切分 / 回显', () => {
    expect(parseUseCasesInput('海报设计, 概念图\n视频脚本，分镜')).toEqual([
      '海报设计',
      '概念图',
      '视频脚本',
      '分镜',
    ])
    expect(formatUseCasesInput(['qa-场景一', 'qa-场景二'])).toBe('qa-场景一\nqa-场景二')
    expect(parseUseCasesInput(formatUseCasesInput(['a', 'b']))).toEqual(['a', 'b'])
  })
})

describe('isValidPricingJson', () => {
  it('合法 JSON 通过，非法 JSON 拦截，留空不阻塞', () => {
    expect(isValidPricingJson('{"free":{"available":true}}')).toBe(true)
    expect(isValidPricingJson('[]')).toBe(true)
    expect(isValidPricingJson('')).toBe(true)
    expect(isValidPricingJson('   ')).toBe(true)
    expect(isValidPricingJson('not-json')).toBe(false)
    expect(isValidPricingJson('{"free":')).toBe(false)
  })
})

describe('toolToFormState / formStateToPayload', () => {
  it('AdminTool → 表单：标签回填取 tag_slugs（不是 tags 名称），数组拼成多行文本', () => {
    const form = toolToFormState(makeAdminTool())
    expect(form.name).toBe('qa-测试工具')
    expect(form.slug).toBe('qa-tool-01')
    expect(form.category_id).toBe(1)
    expect(form.tags).toEqual(['llm', 'writing'])
    expect(form.use_cases_input).toBe('qa-场景一\nqa-场景二')
    expect(form.aliases_input).toBe('qa-测试工具\nqa-test-tool')
    expect(form.pricing).toBe('{"free":{"available":true}}')
    expect(form.status).toBe(1)
    expect(form.is_online).toBe(true)
  })

  it('空 / null tool → 默认表单（status=1、hot_rank=0、difficulty=beginner、pricing_model=freemium）', () => {
    expect(toolToFormState(null)).toEqual(emptyToolFormState())
    expect(emptyToolFormState()).toMatchObject({
      status: 1,
      hot_rank: 0,
      difficulty: 'beginner',
      pricing_model: 'freemium',
      pricing: '{}',
      tags: [],
    })
  })

  it('表单 → 请求体：aliases/use_cases 解析为数组、tags 传 slug 数组、全字段齐全', () => {
    const form = toolToFormState(makeAdminTool({ review_status: 'approved' }))
    form.aliases_input = 'qa-测试工具,qa-alias-1,qa-alias-2'
    form.use_cases_input = 'qa-场景一, qa-场景二\nqa-场景三'
    form.tags = ['llm', 'writing', 'office']
    form.pricing_model = 'freemium'
    form.hot_rank = 3

    const payload = formStateToPayload(form)
    expect(payload.aliases).toEqual(['qa-测试工具', 'qa-alias-1', 'qa-alias-2'])
    expect(payload.use_cases).toEqual(['qa-场景一', 'qa-场景二', 'qa-场景三'])
    expect(payload.tags).toEqual(['llm', 'writing', 'office'])
    expect(payload).toMatchObject({
      name: 'qa-测试工具',
      slug: 'qa-tool-01',
      icon: '🧪',
      description: 'qa 描述',
      category_id: 1,
      difficulty: 'beginner',
      pricing_model: 'freemium',
      pricing: '{"free":{"available":true}}',
      pricing_description: 'qa-免费',
      official_url: 'https://example.com/qa',
      documentation_url: 'https://example.com/qa/docs',
      hot_rank: 3,
      status: 1,
      featured: false,
      is_online: true,
      access_level: 0,
    })
  })

  it('pricing 留空归一成 {}；status/category_id/hot_rank 容错', () => {
    const form = emptyToolFormState()
    form.name = '  X  '
    form.slug = ' x '
    form.pricing = '   '
    form.category_id = ''
    form.status = 0
    form.hot_rank = '7' as any
    const payload = formStateToPayload(form)
    expect(payload.name).toBe('X')
    expect(payload.slug).toBe('x')
    expect(payload.pricing).toBe('{}')
    expect(payload.category_id).toBe(0)
    expect(payload.status).toBe(0)
    expect(payload.hot_rank).toBe(7)
  })
})

describe('保存错误提示', () => {
  it('409 → slug 已存在；400 → 展示后端 message；其它 → 通用失败', () => {
    expect(describeToolSaveError({ code: 409, message: 'slug exists' })).toBe('slug 已存在')
    expect(describeToolSaveError({ code: 400, message: 'invalid pricing value' })).toBe(
      'invalid pricing value'
    )
    expect(describeToolSaveError({ code: 500 })).toBe('保存失败，请稍后重试')
    expect(describeToolSaveError(new Error('network'))).toBe('保存失败，请稍后重试')
    expect(
      describeRelationsSaveError({ code: 400, message: 'invalid relations: chapter does not belong to path' })
    ).toBe('invalid relations: chapter does not belong to path')
  })
})

describe('buildRelationsPayload', () => {
  const state: ToolRelationsData = {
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
        title: '文章标题（展示字段）',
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
        path_title: '路径标题（展示字段）',
        chapter_id: 4,
        chapter_title: '章节标题（展示字段）',
        note: 'qa-章节推荐',
        sort_order: 2,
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
  }

  it('articles 保留原始 source / score，不把 ai 行抹成 manual', () => {
    const payload = buildRelationsPayload(state)
    expect(payload.articles).toEqual([
      { article_id: 30519, source: 'ai', score: 0.87 },
      { article_id: 30520, source: 'manual', score: 1 },
    ])
  })

  it('四个键都发，且每项只带业务字段（不带展示字段）', () => {
    const payload = buildRelationsPayload(state)
    expect(Object.keys(payload).sort()).toEqual(['articles', 'paths', 'professions', 'related_tools'])

    expect(payload.professions).toEqual([
      { profession_id: 1, scene_label: 'qa-场景', reason: 'qa-设计师场景', sort_order: 1 },
    ])
    expect(Object.keys(payload.professions[0]).sort()).toEqual([
      'profession_id',
      'reason',
      'scene_label',
      'sort_order',
    ])

    expect(payload.paths).toEqual([
      { path_id: 1, chapter_id: 4, note: 'qa-章节推荐', sort_order: 2 },
    ])
    expect(Object.keys(payload.paths[0]).sort()).toEqual(['chapter_id', 'note', 'path_id', 'sort_order'])

    expect(payload.related_tools).toEqual([
      { related_tool_id: 1, relation_type: 'related', note: 'qa-相关', sort_order: 1 },
    ])
    expect(Object.keys(payload.related_tools[0]).sort()).toEqual([
      'note',
      'related_tool_id',
      'relation_type',
      'sort_order',
    ])
  })

  it('缺省 source / score 时回落 manual / 1；非法 relation_type 回落 related；四键恒存在', () => {
    const payload = buildRelationsPayload({
      articles: [{ article_id: 9, title: 't' } as any],
      related_tools: [{ related_tool_id: 2, relation_type: 'bogus', note: '', sort_order: 0 }],
    } as any)
    expect(payload.articles[0]).toEqual({ article_id: 9, source: 'manual', score: 1 })
    expect(payload.related_tools[0].relation_type).toBe('related')
    expect(payload.professions).toEqual([])
    expect(payload.paths).toEqual([])

    expect(buildRelationsPayload(null)).toEqual({
      professions: [],
      articles: [],
      paths: [],
      related_tools: [],
    })
  })
})

describe('normalizeRelations / nextSortOrder', () => {
  it('缺失数组回落为空数组，非法 id 过滤，source 归一', () => {
    const data = normalizeRelations({
      professions: [{ profession_id: 1, profession_name: '设计师', scene_label: 'a', reason: 'b', sort_order: 1 }],
      articles: [
        { article_id: 10, title: 'T', source: 'ai', score: 0.5, created_at: '' },
        { article_id: 11, title: 'T2', source: 'weird', score: null },
        { article_id: 0, title: 'bad' },
      ],
    })
    expect(data.professions).toHaveLength(1)
    expect(data.articles).toHaveLength(2)
    expect(data.articles[0].source).toBe('ai')
    expect(data.articles[1].source).toBe('manual')
    expect(data.articles[1].score).toBe(1)
    expect(data.paths).toEqual([])
    expect(data.related_tools).toEqual([])
    expect(normalizeRelations(null)).toEqual({
      professions: [],
      articles: [],
      paths: [],
      related_tools: [],
    })
  })

  it('nextSortOrder = 当前最大 sort_order + 1，空列表为 1', () => {
    expect(nextSortOrder([])).toBe(1)
    expect(nextSortOrder(null)).toBe(1)
    expect(nextSortOrder([{ sort_order: 1 }, { sort_order: 3 }, { sort_order: 2 }])).toBe(4)
  })
})

describe('审核动作 / 状态 / 关联类型文案', () => {
  it('审核 action 中文映射', () => {
    expect(REVIEW_ACTION_LABEL).toEqual({
      approve: '审核通过',
      reject: '审核拒绝',
      request_revision: '退回修改',
    })
    expect(reviewActionLabel('approve')).toBe('审核通过')
    expect(reviewActionLabel('reject')).toBe('审核拒绝')
    expect(reviewActionLabel('request_revision')).toBe('退回修改')
    expect(reviewActionLabel('unknown')).toBe('unknown')
    expect(reviewActionLabel(null)).toBe('—')
  })

  it('审核状态文案与色调', () => {
    expect(reviewStatusLabel('pending')).toBe('待审核')
    expect(reviewStatusLabel('approved')).toBe('已通过')
    expect(reviewStatusLabel('rejected')).toBe('已拒绝')
    expect(reviewStatusLabel('revision_requested')).toBe('退回修改')
    expect(reviewStatusTone('approved')).toBe('moss')
    expect(reviewStatusTone('rejected')).toBe('vermillion')
    expect(reviewStatusTone('pending')).toBe('ochre')
  })

  it('关联类型选项与文案', () => {
    expect(RELATION_TYPE_OPTIONS.map((o) => o.value)).toEqual(['alternative', 'complement', 'related'])
    expect(RELATION_TYPE_OPTIONS.map((o) => o.label)).toEqual(['同类替代', '搭配使用', '相关'])
    expect(relationTypeLabel('alternative')).toBe('同类替代')
    expect(relationTypeLabel('complement')).toBe('搭配使用')
    expect(relationTypeLabel('related')).toBe('相关')
  })
})
