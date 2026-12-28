import { describe, expect, it } from 'vitest'
import {
  DIFFICULTY_LABEL,
  PRICING_LABEL,
  SORT_OPTIONS,
  buildToolListApiParams,
  buildToolListQuery,
  deriveTagOptions,
  isSameToolListState,
  parseToolListQuery,
} from '~/app/lib/toolListState'

describe('parseToolListQuery', () => {
  it('空 query → 默认热门，不带任何可选筛选键', () => {
    const state = parseToolListQuery({})
    expect(state).toEqual({ sort_by: 'hot' })
    expect(parseToolListQuery(null)).toEqual({ sort_by: 'hot' })
    expect(parseToolListQuery(undefined)).toEqual({ sort_by: 'hot' })
  })

  it('合法参数全部读出（category_id=7 保留成数字 7）', () => {
    const state = parseToolListQuery({
      category_id: '7',
      pricing_model: 'freemium',
      difficulty: 'advanced',
      tag: 'writing',
      search: '写作',
      sort_by: 'rating',
    })
    expect(state).toEqual({
      category_id: 7,
      pricing_model: 'freemium',
      difficulty: 'advanced',
      tag: 'writing',
      search: '写作',
      sort_by: 'rating',
    })
  })

  it('vue-router 的数组 query 取第一个值', () => {
    const state = parseToolListQuery({ category_id: ['7', '8'], sort_by: ['created_at'] })
    expect(state.category_id).toBe(7)
    expect(state.sort_by).toBe('created_at')
  })

  it('非法枚举值丢弃 → 回到默认，合法的保留', () => {
    const state = parseToolListQuery({
      pricing_model: 'xxx',
      difficulty: '9',
      sort_by: 'popularity',
      category_id: 'abc',
      tag: 'llm',
    })
    expect(state).toEqual({ tag: 'llm', sort_by: 'hot' })
    expect(state.pricing_model).toBeUndefined()
    expect(state.difficulty).toBeUndefined()
    expect(state.category_id).toBeUndefined()
  })

  it('category_id 非正整数丢弃，空白 search/tag 丢弃', () => {
    expect(parseToolListQuery({ category_id: '0' }).category_id).toBeUndefined()
    expect(parseToolListQuery({ category_id: '-3' }).category_id).toBeUndefined()
    expect(parseToolListQuery({ category_id: '7abc' }).category_id).toBeUndefined()
    expect(parseToolListQuery({ search: '   ' }).search).toBeUndefined()
    expect(parseToolListQuery({ tag: '   ' }).tag).toBeUndefined()
  })
})

describe('buildToolListQuery', () => {
  it('默认状态 / 空值不写进 URL', () => {
    expect(buildToolListQuery({ sort_by: 'hot' })).toEqual({})
    expect(
      buildToolListQuery({
        category_id: undefined,
        pricing_model: undefined,
        difficulty: undefined,
        tag: '',
        search: '',
        sort_by: 'hot',
      })
    ).toEqual({})
  })

  it('写回参数名与 API 同名（snake_case）', () => {
    const query = buildToolListQuery({
      category_id: 7,
      pricing_model: 'free',
      difficulty: 'beginner',
      tag: 'llm',
      search: '图像',
      sort_by: 'created_at',
    })
    expect(query).toEqual({
      category_id: '7',
      pricing_model: 'free',
      difficulty: 'beginner',
      tag: 'llm',
      search: '图像',
      sort_by: 'created_at',
    })
  })

  it('sort_by=hot 省略；非法值不写回', () => {
    expect(buildToolListQuery({ sort_by: 'hot' })).toEqual({})
    expect(
      buildToolListQuery({ pricing_model: 'xxx' as any, difficulty: '9' as any, sort_by: 'bogus' as any })
    ).toEqual({})
  })

  it('parse → build 往返保持一致', () => {
    const query = { category_id: '7', pricing_model: 'paid', difficulty: 'intermediate', search: '写作' }
    expect(buildToolListQuery(parseToolListQuery(query))).toEqual({
      category_id: '7',
      pricing_model: 'paid',
      difficulty: 'intermediate',
      search: '写作',
    })
  })
})

describe('buildToolListApiParams', () => {
  it('固定 page=1 / pageSize=24，默认 sortBy=hot，不传空筛选', () => {
    const params = buildToolListApiParams({ sort_by: 'hot' })
    expect(params).toEqual({ page: 1, pageSize: 24, sortBy: 'hot' })
    expect('categoryId' in params).toBe(false)
    expect('tag' in params).toBe(false)
    expect('search' in params).toBe(false)
  })

  it('筛选条件映射为 camelCase 入参', () => {
    const params = buildToolListApiParams({
      category_id: 7,
      pricing_model: 'opensource',
      difficulty: 'advanced',
      tag: 'coding',
      search: '  代码  ',
      sort_by: 'rating',
    })
    expect(params).toEqual({
      page: 1,
      pageSize: 24,
      categoryId: 7,
      pricingModel: 'opensource',
      difficulty: 'advanced',
      tag: 'coding',
      search: '代码',
      sortBy: 'rating',
    })
  })

  it('非法值丢弃', () => {
    const params = buildToolListApiParams({
      category_id: 0,
      pricing_model: 'xxx' as any,
      difficulty: '9' as any,
      sort_by: 'bogus' as any,
    })
    expect(params).toEqual({ page: 1, pageSize: 24, sortBy: 'hot' })
  })
})

describe('deriveTagOptions', () => {
  it('tags[i] ↔ tag_slugs[i] 按位 zip，按 slug 去重保留首次出现顺序', () => {
    const options = deriveTagOptions([
      {
        tags: ['大语言模型', '写作', '对话'],
        tag_slugs: ['llm', 'writing', 'chat'],
      },
      {
        tags: ['写作', '图像生成', '大语言模型'],
        tag_slugs: ['writing', 'image-gen', 'llm'],
      },
      {
        tags: ['代码'],
        tag_slugs: ['coding'],
      },
    ])
    expect(options).toEqual([
      { slug: 'llm', name: '大语言模型' },
      { slug: 'writing', name: '写作' },
      { slug: 'chat', name: '对话' },
      { slug: 'image-gen', name: '图像生成' },
      { slug: 'coding', name: '代码' },
    ])
  })

  it('两个数组不等长时只 zip 到较短的长度；空 slug / 空输入安全', () => {
    const options = deriveTagOptions([
      { tags: ['甲', '乙'], tag_slugs: ['a'] },
      { tags: ['丙'], tag_slugs: ['c', 'd'] },
      { tags: null as any, tag_slugs: ['x'] },
      null as any,
    ])
    expect(options).toEqual([
      { slug: 'a', name: '甲' },
      { slug: 'c', name: '丙' },
    ])
    expect(deriveTagOptions(null)).toEqual([])
    expect(deriveTagOptions(undefined)).toEqual([])
  })
})

describe('常量映射', () => {
  it('PRICING_LABEL / DIFFICULTY_LABEL / SORT_OPTIONS 文案对齐 PRD', () => {
    expect(PRICING_LABEL).toEqual({
      free: '免费',
      freemium: '免费增值',
      paid: '付费',
      opensource: '开源',
    })
    expect(DIFFICULTY_LABEL).toEqual({
      beginner: '入门',
      intermediate: '进阶',
      advanced: '高级',
    })
    expect(SORT_OPTIONS).toEqual([
      { value: 'hot', label: '热门' },
      { value: 'rating', label: '评分' },
      { value: 'created_at', label: '最新' },
    ])
  })

  it('isSameToolListState 忽略 undefined 与空串差异', () => {
    expect(isSameToolListState({ sort_by: 'hot' }, { sort_by: 'hot', search: undefined })).toBe(true)
    expect(isSameToolListState({ sort_by: 'hot' }, { sort_by: 'hot', search: 'x' })).toBe(false)
    expect(isSameToolListState({ category_id: 7, sort_by: 'hot' }, { category_id: 7, sort_by: 'hot' })).toBe(true)
  })
})
