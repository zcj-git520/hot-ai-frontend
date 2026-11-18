<template>
  <section id="dossier" class="border-t-2 border-ink pt-6">
    <div class="flex items-center gap-3 mb-6">
      <span class="font-serif font-black text-seal text-[1.4rem] leading-none tracking-[0.04em]">贰</span>
      <h3 class="font-serif font-bold text-[18px] tracking-[0.06em]">我 的 卷 宗</h3>
    </div>

    <p class="-mt-3 mb-6 font-serif text-[14px] text-ink-mute">
      填了卷宗，文章页会告诉你「这条和你的岗位相关吗」。
    </p>

    <div class="space-y-6">
      <!-- 主职业 -->
      <div>
        <label class="font-mono text-[12px] tracking-[0.12em] uppercase text-ink-mute">
          主 职 业
        </label>
        <select
          v-model="primary"
          class="mt-2 block w-full max-w-sm border-b-2 border-ink bg-transparent py-2 font-serif text-[15px] focus:outline-none"
        >
          <!-- 「未选择」只是未设置时的显示文案，不是「清除」按钮：
               后端 UpdateUserPreferences 把空串当「不修改」，
               所以清不掉主职业。要换职业直接选另一个即可。 -->
          <option value="" disabled>（未选择）</option>
          <option v-for="p in professions" :key="p.id" :value="p.name">
            {{ p.name }}
          </option>
        </select>
      </div>

      <!-- 关注领域 -->
      <div>
        <label class="font-mono text-[12px] tracking-[0.12em] uppercase text-ink-mute">
          关 注 领 域
        </label>
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            v-for="c in categories"
            :key="c.id"
            type="button"
            class="border px-3 py-1 font-serif text-[13px] transition-colors"
            :class="
              domains.includes(c.name)
                ? 'border-ink bg-ink text-paper'
                : 'border-rule-soft text-ink hover:border-ink'
            "
            @click="toggleDomain(c.name)"
          >
            {{ c.name }}
          </button>
        </div>
      </div>

      <!-- 技能关键词 -->
      <div>
        <label class="font-mono text-[12px] tracking-[0.12em] uppercase text-ink-mute">
          技 能
        </label>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span
            v-for="s in skills"
            :key="s"
            class="inline-flex items-center gap-1 border border-ink px-2 py-1 font-serif text-[13px]"
          >
            {{ s }}
            <button type="button" class="text-ink-mute hover:text-vermillion" @click="removeSkill(s)">
              ×
            </button>
          </span>
          <input
            v-model="skillInput"
            type="text"
            placeholder="输入后回车"
            class="border-b border-rule-soft bg-transparent px-2 py-1 font-serif text-[14px] focus:border-ink focus:outline-none"
            @keydown.enter.prevent="addSkill"
          />
        </div>
      </div>

      <button type="button" class="btn btn--ink" :disabled="saving" @click="save">
        {{ saving ? '保存中…' : '保 存 卷 宗' }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { articleApi, professionApi, userApi } from '~/app/lib/api'
import { useToast } from '~/composables/useToast'

const professions = ref<Array<{ id: number; name: string }>>([])
// 关注领域 —— 选项来自 /api/articles/categories，用 categories.name
// （与 categories 表一致，将来按分类过滤文章时名字才对得上）
const categories = ref<Array<{ id: number; name: string; code: string }>>([])
const primary = ref('')
const domains = ref<string[]>([])
const skills = ref<string[]>([])
const skillInput = ref('')
const saving = ref(false)

const { toastSuccess, toastError } = useToast()

onMounted(async () => {
  try {
    // 方法名是 getList 不是 list；参数是 camelCase 的 pageSize
    const res: any = await professionApi.getList({ page: 1, pageSize: 100 })
    // 后端返回 {professions: [...], total, page, page_size, total_pages}
    // 拦截器已经解开 data，所以 professions 就在 res 上；
    // 但旧接口可能仍带 data 层，两条路径都兜住（与 pages/professions/all.vue 一致）
    const list: any[] = res?.data?.professions || res?.professions || []
    professions.value = list.map((p: any) => ({ id: p.id, name: p.name }))
  } catch (e) {
    // 职业清单拿不到不影响填写其它字段
  }

  try {
    // 关注领域的选项跟文章列表页同源：/api/articles/categories
    const res: any = await articleApi.getCategories()
    // 拦截器把 {code,message,data:[...]} 解成了数组本身，双路径兜底
    const list: any[] = Array.isArray(res) ? res : res?.data || []
    categories.value = list.map((c: any) => ({ id: c.id, name: c.name, code: c.code }))
  } catch (e) {
    // 分类清单拿不到就不显示「关注领域」按钮
  }

  try {
    const profile: any = await userApi.getProfile()
    const prefs = profile?.data?.preferences || profile?.preferences || {}
    primary.value = prefs.primary_profession || ''
    // 关注领域存 interested_categories（agent 侧渲染成「关注领域」）。
    // followed_professions（关注职业）本组件不写，保留库里已有值。
    domains.value = Array.isArray(prefs.interested_categories)
      ? prefs.interested_categories
      : []
    skills.value = Array.isArray(prefs.skill_keywords) ? prefs.skill_keywords : []
  } catch (e) {
    // 未登录或拉取失败时留空即可
  }
})

function toggleDomain(name: string) {
  const i = domains.value.indexOf(name)
  if (i >= 0) domains.value.splice(i, 1)
  else domains.value.push(name)
}

function addSkill() {
  const v = skillInput.value.trim()
  if (!v) return
  if (!skills.value.includes(v)) skills.value.push(v)
  skillInput.value = ''
}

function removeSkill(s: string) {
  skills.value = skills.value.filter((x) => x !== s)
}

async function save() {
  saving.value = true
  try {
    await userApi.updatePreferences({
      primary_profession: primary.value,
      interested_categories: domains.value,
      skill_keywords: skills.value
    })
    toastSuccess('卷宗已存')
  } catch (e: any) {
    toastError(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}
</script>
