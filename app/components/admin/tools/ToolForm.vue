<template>
  <div class="tool-form">
    <!-- 基本信息 -->
    <section class="form-section">
      <h3 class="form-section-title">基本信息</h3>
      <div class="form-grid">
        <div class="form-item">
          <label class="form-label" for="tool-form-name">工具名称 name *</label>
          <input
            id="tool-form-name"
            v-model="form.name"
            name="name"
            type="text"
            class="form-input"
            placeholder="例如：ChatGPT"
          />
        </div>
        <div class="form-item">
          <label class="form-label" for="tool-form-slug">Slug *</label>
          <input
            id="tool-form-slug"
            v-model="form.slug"
            name="slug"
            type="text"
            class="form-input"
            placeholder="例如：chatgpt（唯一，重复会提示 slug 已存在）"
          />
        </div>
        <div class="form-item">
          <label class="form-label" for="tool-form-icon">图标 icon</label>
          <input
            id="tool-form-icon"
            v-model="form.icon"
            name="icon"
            type="text"
            class="form-input"
            placeholder="emoji，例如：🤖"
          />
        </div>
        <div class="form-item">
          <label class="form-label" for="tool-form-category">分类 category_id</label>
          <select
            id="tool-form-category"
            v-model="form.category_id"
            name="category_id"
            class="form-select"
          >
            <option value="">未分类</option>
            <option v-for="cat in categories" :key="cat.id" :value="cat.id">
              {{ cat.name }}
            </option>
          </select>
        </div>
      </div>
      <div class="form-item">
        <label class="form-label" for="tool-form-description">一句话描述 description</label>
        <textarea
          id="tool-form-description"
          v-model="form.description"
          name="description"
          class="form-textarea"
          rows="3"
          placeholder="用一句话说明它在工作里帮上什么忙…"
        />
      </div>
    </section>

    <!-- 价格 / 难度 -->
    <section class="form-section">
      <h3 class="form-section-title">价格与难度</h3>
      <div class="form-grid">
        <div class="form-item">
          <label class="form-label" for="tool-form-pricing-model">价格模式 pricing_model</label>
          <select
            id="tool-form-pricing-model"
            v-model="form.pricing_model"
            name="pricing_model"
            class="form-select"
          >
            <option v-for="opt in PRICING_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}（{{ opt.value }}）
            </option>
          </select>
        </div>
        <div class="form-item">
          <label class="form-label" for="tool-form-difficulty">难度 difficulty</label>
          <select
            id="tool-form-difficulty"
            v-model="form.difficulty"
            name="difficulty"
            class="form-select"
          >
            <option v-for="opt in DIFFICULTY_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}（{{ opt.value }}）
            </option>
          </select>
        </div>
      </div>
      <div class="form-item">
        <label class="form-label" for="tool-form-pricing">价格明细 pricing（JSON 字符串）</label>
        <textarea
          id="tool-form-pricing"
          v-model="form.pricing"
          name="pricing"
          class="form-textarea form-textarea--mono"
          rows="3"
          placeholder='JSON 字符串，例如：{"free":{"available":true}}'
        />
        <p class="form-hint">必须是合法 JSON（保存前会本地校验）；留空按空对象保存。</p>
      </div>
      <div class="form-item">
        <label class="form-label" for="tool-form-pricing-desc">价格说明 pricing_description</label>
        <textarea
          id="tool-form-pricing-desc"
          v-model="form.pricing_description"
          name="pricing_description"
          class="form-textarea"
          rows="2"
          placeholder="例如：免费版有额度限制，Pro 版 $20/月…"
        />
      </div>
    </section>

    <!-- 场景 / 标签 / 别名 -->
    <section class="form-section">
      <h3 class="form-section-title">场景、标签与别名</h3>
      <div class="form-item">
        <label class="form-label" for="tool-form-use-cases">使用场景 use_cases（逗号或换行分隔）</label>
        <textarea
          id="tool-form-use-cases"
          v-model="form.use_cases_input"
          name="use_cases"
          class="form-textarea"
          rows="3"
          placeholder="每行一个，或用逗号分隔，例如：海报设计, 概念图"
        />
      </div>
      <div class="form-item">
        <span class="form-label">标签 tags（多选，提交 slug；回填自 tool.tag_slugs）</span>
        <div v-if="tagChoices.length" class="tag-options" role="group" aria-label="标签多选">
          <label
            v-for="tag in tagChoices"
            :key="tag.slug"
            class="tag-option"
            :class="{ 'is-checked': form.tags.includes(tag.slug) }"
            :title="tag.slug"
          >
            <input v-model="form.tags" type="checkbox" name="tags" :value="tag.slug" />
            <span>{{ tag.name }}</span>
          </label>
        </div>
        <p v-else class="form-hint">暂无可用标签（候选来自 GET /api/tools?page_size=50 的 tags ↔ tag_slugs）</p>
      </div>
      <div class="form-item">
        <label class="form-label" for="tool-form-aliases">别名 aliases（逗号或换行分隔）</label>
        <textarea
          id="tool-form-aliases"
          v-model="form.aliases_input"
          name="aliases"
          data-field="aliases"
          class="form-textarea"
          rows="3"
          placeholder="多个别名用逗号或换行分隔，例如：qa-测试工具,qa-alias-1,qa-alias-2"
        />
        <p class="form-hint">保存为 JSON 字符串数组；搜索（search）会命中别名。</p>
      </div>
    </section>

    <!-- 链接与排序 -->
    <section class="form-section">
      <h3 class="form-section-title">链接与排序</h3>
      <div class="form-grid">
        <div class="form-item">
          <label class="form-label" for="tool-form-official-url">官网 official_url</label>
          <input
            id="tool-form-official-url"
            v-model="form.official_url"
            name="official_url"
            type="url"
            class="form-input"
            placeholder="https://…"
          />
        </div>
        <div class="form-item">
          <label class="form-label" for="tool-form-doc-url">文档 documentation_url</label>
          <input
            id="tool-form-doc-url"
            v-model="form.documentation_url"
            name="documentation_url"
            type="url"
            class="form-input"
            placeholder="https://…"
          />
        </div>
        <div class="form-item">
          <label class="form-label" for="tool-form-hot-rank">热门序位 hot_rank</label>
          <input
            id="tool-form-hot-rank"
            v-model.number="form.hot_rank"
            name="hot_rank"
            type="number"
            class="form-input"
            placeholder="0"
          />
        </div>
        <div class="form-item">
          <label class="form-label" for="tool-form-status">状态 status</label>
          <select
            id="tool-form-status"
            v-model.number="form.status"
            name="status"
            class="form-select"
          >
            <option :value="1">启用（1）</option>
            <option :value="0">停用（0）</option>
          </select>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ToolCategory } from '~/types/tool'
import type { TagOption } from '~/app/lib/toolListState'
import {
  DIFFICULTY_OPTIONS,
  PRICING_OPTIONS,
} from '~/app/lib/toolListState'
import type { ToolFormState } from '~/app/lib/toolAdminState'

const props = defineProps<{
  form: ToolFormState
  categories: ToolCategory[]
  tagOptions: TagOption[]
}>()

/** 已选 slug 可能不在候选里（如新标签）→ 补进多选，保证回填可见 */
const tagChoices = computed<TagOption[]>(() => {
  const options = [...(props.tagOptions || [])]
  for (const slug of props.form.tags || []) {
    if (slug && !options.some((o) => o.slug === slug)) {
      options.push({ slug, name: slug })
    }
  }
  return options
})
</script>

<style scoped>
.tool-form {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}
.form-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.form-section-title {
  margin: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule-soft);
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}
@media (max-width: 720px) {
  .form-grid { grid-template-columns: 1fr; }
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
}
.form-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-mute);
}
.form-input,
.form-select,
.form-textarea {
  width: 100%;
  padding: 0.5rem 0.75rem;
  font: inherit;
  font-size: 0.875rem;
  color: var(--ink);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  transition: all 160ms ease;
  box-sizing: border-box;
}
.form-textarea { resize: vertical; min-height: 4.5rem; line-height: 1.5; }
.form-textarea--mono { font-family: 'IBM Plex Mono', ui-monospace, monospace; font-size: 0.8125rem; }
.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--ink-faint);
}
.form-hint {
  margin: 0;
  font-size: 0.6875rem;
  color: var(--ink-faint);
  line-height: 1.5;
}
.tag-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.tag-option {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.3125rem 0.625rem;
  font-size: 0.8125rem;
  color: var(--ink-soft);
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-radius: 3px;
  cursor: pointer;
  user-select: none;
  transition: all 160ms ease;
}
.tag-option:hover { border-color: var(--ink); }
.tag-option.is-checked {
  color: var(--paper);
  background: var(--ink);
  border-color: var(--ink);
}
.tag-option input { accent-color: var(--vermillion); }
</style>
