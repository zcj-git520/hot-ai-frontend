<template>
  <div class="tool-new-page">
    <nav class="crumb">
      <NuxtLink to="/admin/tools" class="back-link">← 返回工具列表</NuxtLink>
    </nav>

    <AdminPageHeader
      seal="具"
      kicker="编 辑 台 · NEW TOOL"
      title="新建工具"
      subtitle="新建一个 AI 工具档案；提交后跳转到编辑页，可继续维护关联"
    >
      <template #actions>
        <NuxtLink to="/admin/tools" class="btn-ghost">取消</NuxtLink>
        <button type="button" class="btn-ink" :disabled="submitting" @click="handleCreate">
          {{ submitting ? '提交中…' : '创建工具' }}
        </button>
      </template>
    </AdminPageHeader>

    <section class="panel">
      <ToolForm :form="form" :categories="categories" :tag-options="tagOptions" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminApi, toolApi } from '~/app/lib/api'
import { useToast } from '~/composables/useToast'
import ToolForm from '~/app/components/admin/tools/ToolForm.vue'
import { deriveTagOptions, type TagOption } from '~/app/lib/toolListState'
import {
  describeToolSaveError,
  emptyToolFormState,
  formStateToPayload,
  isValidPricingJson,
  type ToolFormState,
} from '~/app/lib/toolAdminState'
import type { ToolCategory } from '~/types/tool'

definePageMeta({
  layout: 'admin',
  middleware: 'admin-auth',
})

const { toastSuccess, toastError } = useToast()

const form = ref<ToolFormState>(emptyToolFormState())
const categories = ref<ToolCategory[]>([])
const tagOptions = ref<TagOption[]>([])
const submitting = ref(false)

const loadOptions = async () => {
  try {
    const res: any = await toolApi.getCategories()
    const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
    categories.value = list
  } catch {
    categories.value = []
  }
  try {
    const res: any = await toolApi.getList({ page: 1, pageSize: 50 })
    const payload =
      res && typeof res === 'object' && !Array.isArray(res) && 'list' in res ? res : res?.data
    const list = Array.isArray(payload?.list) ? payload.list : []
    tagOptions.value = deriveTagOptions(list)
  } catch {
    tagOptions.value = []
  }
}

const handleCreate = async () => {
  if (!form.value.name.trim() || !form.value.slug.trim()) {
    toastError('工具名称和 slug 不能为空')
    return
  }
  if (!isValidPricingJson(form.value.pricing)) {
    toastError('价格明细 pricing 不是合法 JSON')
    return
  }
  submitting.value = true
  try {
    const payload = formStateToPayload(form.value)
    const res: any = await adminApi.tool.createTool(payload)
    const newId = res?.id ?? res?.data?.id
    toastSuccess('工具已创建')
    if (newId) {
      await navigateTo(`/admin/tools/${newId}`)
    } else {
      await navigateTo('/admin/tools')
    }
  } catch (error: any) {
    toastError(describeToolSaveError(error))
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  void loadOptions()
})
</script>

<style scoped>
.tool-new-page {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding-bottom: 3rem;
}
.crumb { font-size: 0.8125rem; }
.back-link { color: var(--ink-mute); text-decoration: none; }
.back-link:hover { color: var(--vermillion); }
.panel {
  padding: 1.25rem;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 4px;
}
.btn-ink,
.btn-ghost {
  padding: 0.5rem 1rem;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  border-radius: 3px;
  cursor: pointer;
  border: 1px solid var(--ink);
  transition: all 160ms ease;
  white-space: nowrap;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
.btn-ink { color: var(--paper); background: var(--ink); }
.btn-ink:hover:not(:disabled) { background: var(--vermillion); border-color: var(--vermillion); }
.btn-ink:disabled { opacity: 0.45; cursor: not-allowed; }
.btn-ghost { color: var(--ink-soft); background: transparent; border-color: var(--rule-soft); }
.btn-ghost:hover { border-color: var(--ink); color: var(--ink); }
</style>
