<template>
  <div class="pt">
    <ProfessionTabBar
      :active="active"
      :tabs="visibleTabs"
      @change="onChange"
    />

    <KeepAlive>
      <ProfessionRiskTab
        v-if="active === 'risk'"
        :profession="profession"
        :key="`risk-${profession.id}`"
      />
      <ProfessionLearningTab
        v-else-if="active === 'learning'"
        :profession-id="profession.id"
        :all-href="allHrefFor('learning')"
        :key="`learning-${profession.id}`"
      />
      <ProfessionRecruitTab
        v-else-if="active === 'recruit'"
        :profession-id="profession.id"
        :all-href="allHrefFor('recruit')"
        :key="`recruit-${profession.id}`"
      />
      <!-- 01A：AI 解读（职业分析师子代理的解读） -->
      <ProfessionAiTab
        v-else-if="active === 'ai'"
        :profession="profession"
        :key="`ai-${profession.id}`"
      />
    </KeepAlive>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ProfessionTabBar from './ProfessionTabBar.vue'
import ProfessionRiskTab from './ProfessionRiskTab.vue'
import ProfessionLearningTab from './ProfessionLearningTab.vue'
import ProfessionRecruitTab from './ProfessionRecruitTab.vue'
import ProfessionAiTab from './ProfessionAiTab.vue'
import { useTabHash } from '~/app/composables/useTabHash'

type TabKey = 'risk' | 'learning' | 'recruit' | 'ai'

const props = defineProps<{
  profession: any
  pathsCount?: number
  jobsCount?: number
}>()

const { active, set } = useTabHash<TabKey>(['risk', 'learning', 'recruit', 'ai'])

function onChange(k: TabKey) { set(k) }

function allHrefFor(tab: TabKey): string {
  const id = props.profession?.id
  if (id == null) return '/'
  if (tab === 'learning') return `/learning-paths?profession_id=${id}`
  if (tab === 'recruit')  return `/jobs?profession_id=${id}`
  return `/professions/${id}`
}

const visibleTabs = computed(() => [
  { key: 'risk'     as const, label: '风险档案' },
  { key: 'learning' as const, label: '学习路径', count: props.pathsCount },
  { key: 'recruit'  as const, label: '相关招聘', count: props.jobsCount },
  { key: 'ai'       as const, label: 'AI 解读' },
])
</script>