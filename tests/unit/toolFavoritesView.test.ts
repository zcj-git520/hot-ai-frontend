import { describe, expect, it } from 'vitest'
import { joinFavoriteTools } from '~/app/lib/toolFavoritesView'

const favItems = [
  { id: 'fav-1', type: 'tool', target_id: '1', target_title: 'ChatGPT' },
  { id: 'fav-2', type: 'tool', target_id: '7', target_title: 'Midjourney' },
  { id: 'fav-3', type: 'tool', target_id: '999', target_title: '已下线工具' },
]

const toolList = [
  { id: 1, name: 'ChatGPT', slug: 'chatgpt', icon: '🤖', pricing_model: 'freemium', description: '对话助手' },
  { id: 7, name: 'Midjourney', slug: 'midjourney', icon: '🎨', pricing_model: 'paid', description: '图像生成' },
]

describe('joinFavoriteTools', () => {
  it('按收藏列表顺序合并 tools：target_id(string) → tool.id，带 slug/icon/pricing_model/名称', () => {
    const result = joinFavoriteTools(favItems as any, toolList as any)
    expect(result.map((x) => x.toolId)).toEqual(['1', '7', '999'])
    expect(result[0]).toMatchObject({
      toolId: '1',
      favoriteId: 'fav-1',
      name: 'ChatGPT',
      icon: '🤖',
      slug: 'chatgpt',
      pricingModel: 'freemium',
      linked: true,
    })
    expect(result[1]).toMatchObject({
      toolId: '7',
      favoriteId: 'fav-2',
      name: 'Midjourney',
      icon: '🎨',
      slug: 'midjourney',
      pricingModel: 'paid',
      linked: true,
    })
  })

  it('找不到对应工具（下线/删除）→ 保留条目、linked=false，名称回落 target_title，icon 取首字', () => {
    const result = joinFavoriteTools(favItems as any, toolList as any)
    const missing = result[2]
    expect(missing.toolId).toBe('999')
    expect(missing.favoriteId).toBe('fav-3')
    expect(missing.name).toBe('已下线工具')
    expect(missing.icon).toBe('已')
    expect(missing.slug).toBe('')
    expect(missing.linked).toBe(false)
  })

  it('只保留 type=tool（或 type 缺省）的收藏；跳过非 tool 类型和非法项', () => {
    const result = joinFavoriteTools(
      [
        { id: 'f-art', type: 'article', target_id: '1', target_title: '文章' },
        { id: 'f-tool', type: 'tool', target_id: '1', target_title: 'ChatGPT' },
        { id: 'f-no-type', target_id: '7', target_title: 'Midjourney' },
        { id: 'f-null', type: 'tool', target_id: null as any, target_title: 'bad' },
        null as any,
      ] as any,
      toolList as any
    )
    expect(result.map((x) => x.favoriteId)).toEqual(['f-tool', 'f-no-type'])
  })

  it('同一 tool_id 去重（保留第一条）；无 tool/title 时名称回落 工具 #id', () => {
    const result = joinFavoriteTools(
      [
        { id: 'a', type: 'tool', target_id: '5', target_title: '第一次' },
        { id: 'b', type: 'tool', target_id: '5', target_title: '第二次' },
        { id: 'c', type: 'tool', target_id: '88', target_title: '' },
      ] as any,
      []
    )
    expect(result.map((x) => x.favoriteId)).toEqual(['a', 'c'])
    expect(result[0].name).toBe('第一次')
    expect(result[1].name).toBe('工具 #88')
  })

  it('空 / null 输入安全返回 []', () => {
    expect(joinFavoriteTools([], [])).toEqual([])
    expect(joinFavoriteTools(null, null)).toEqual([])
    expect(joinFavoriteTools(undefined, undefined)).toEqual([])
  })
})
