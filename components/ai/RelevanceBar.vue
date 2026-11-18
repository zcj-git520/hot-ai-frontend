<template>
  <section v-if="rows.length" class="mt-8 border-t-2 border-ink pt-4">
    <h3 class="font-serif font-bold tracking-[0.22em] text-[13px] uppercase">
      本 文 影 响
    </h3>
    <p v-if="hasPrimary" class="mt-2 font-serif text-[14px] text-ink-mute">
      与「{{ primaryProfession }}」相关
    </p>
    <ul class="mt-3 space-y-2">
      <li
        v-for="row in rows"
        :key="row.profession"
        class="flex items-center gap-3"
        :class="row.isPrimary ? 'text-vermillion' : 'text-ink'"
      >
        <span class="w-28 shrink-0 font-serif text-[14px] truncate">
          {{ row.profession }}
        </span>
        <span class="h-1.5 flex-1 bg-rule-soft">
          <span
            class="block h-full"
            :class="row.isPrimary ? 'bg-vermillion' : 'bg-ink-mute'"
            :style="{ width: `${Math.round(row.relevance * 100)}%` }"
          />
        </span>
        <span class="w-10 shrink-0 text-right font-mono text-[12px]">
          {{ Math.round(row.relevance * 100) }}
        </span>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    impacts?: Array<{ profession: string; relevance: number }>
    primaryProfession?: string
  }>(),
  { impacts: () => [], primaryProfession: '' }
)

const rows = computed(() =>
  (props.impacts || [])
    .filter((i) => i && i.profession)
    .slice(0, 3)
    .map((i) => ({
      profession: i.profession,
      relevance: Math.max(0, Math.min(1, Number(i.relevance) || 0)),
      isPrimary: !!props.primaryProfession && i.profession === props.primaryProfession
    }))
)

const hasPrimary = computed(() => rows.value.some((r) => r.isPrimary))
</script>
