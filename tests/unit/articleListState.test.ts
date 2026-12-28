import { describe, it, expect } from 'vitest'
import {
  buildListLink,
  buildListQuery,
  buildListQueryString,
  listStateKey,
  parseListState,
} from '~/app/lib/articleListState'

describe('parseListState', () => {
  it('空 query 回落到默认状态', () => {
    expect(parseListState({})).toEqual({ page: 1, category: 'all', keyword: '' })
  })

  it('读出页码', () => {
    expect(parseListState({ page: '3' }).page).toBe(3)
  })

  it('非法页码回落到第 1 页', () => {
    expect(parseListState({ page: 'abc' }).page).toBe(1)
    expect(parseListState({ page: '0' }).page).toBe(1)
    expect(parseListState({ page: '-2' }).page).toBe(1)
    expect(parseListState({ page: '2.7' }).page).toBe(2)
  })

  it('query 值是数组时取第一项', () => {
    expect(parseListState({ page: ['4', '9'] }).page).toBe(4)
    expect(parseListState({ category: ['ai', 'x'] }).category).toBe('ai')
  })

  it('读出分类与关键词', () => {
    expect(parseListState({ category: 'ai', keyword: 'GPT' })).toEqual({
      page: 1,
      category: 'ai',
      keyword: 'GPT',
    })
  })

  it('未知 / 空分类回落到 all', () => {
    expect(parseListState({ category: '' }).category).toBe('all')
    expect(parseListState({ category: '   ' }).category).toBe('all')
  })
})

describe('buildListQuery', () => {
  it('默认值不写进 query —— URL 保持干净', () => {
    expect(buildListQuery({ page: 1, category: 'all', keyword: '' })).toEqual({})
  })

  it('非默认值写进 query', () => {
    expect(buildListQuery({ page: 3, category: 'ai', keyword: 'GPT' })).toEqual({
      page: '3',
      category: 'ai',
      keyword: 'GPT',
    })
  })
})

describe('buildListQueryString', () => {
  it('空状态返回空串', () => {
    expect(buildListQueryString({ page: 1, category: 'all', keyword: '' })).toBe('')
  })

  it('关键词被 URL 编码', () => {
    expect(buildListQueryString({ page: 2, keyword: '大模型' })).toBe(
      'page=2&keyword=%E5%A4%A7%E6%A8%A1%E5%9E%8B'
    )
  })
})

describe('buildListLink', () => {
  it('默认状态返回 /articles', () => {
    expect(buildListLink({ page: 1, category: 'all', keyword: '' })).toBe('/articles')
  })

  it('带上页码 / 分类 / 关键词', () => {
    expect(buildListLink({ page: 3, category: 'ai', keyword: 'GPT' })).toBe(
      '/articles?page=3&category=ai&keyword=GPT'
    )
  })
})

describe('listStateKey', () => {
  it('相同状态得到相同 key', () => {
    expect(listStateKey({ page: 3, category: 'ai', keyword: 'GPT' })).toBe(
      listStateKey({ page: 3, category: 'ai', keyword: 'GPT' })
    )
  })

  it('不同状态得到不同 key', () => {
    expect(listStateKey({ page: 3 })).not.toBe(listStateKey({ page: 4 }))
    expect(listStateKey({ page: 3, category: 'ai' })).not.toBe(
      listStateKey({ page: 3, category: 'job' })
    )
  })
})
