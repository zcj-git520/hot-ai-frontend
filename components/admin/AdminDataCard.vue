<script setup lang="ts">
defineProps<{
  seal?: string       // 单字符印章: 图标位
  sealColor?: 'ink' | 'vermillion' | 'moss' | 'ochre' | 'indigo'
  title: string
  description?: string
  badges?: Array<{ text: string; tone?: 'ink' | 'vermillion' | 'moss' | 'ochre' | 'indigo' | 'mute' }>
  meta?: Array<{ icon?: string; text: string }>
  footer?: string     // 时间戳 / 创建日期
}>()
</script>

<template>
  <article class="data-card">
    <header class="card-head">
      <span
        v-if="seal"
        class="card-seal"
        :class="`card-seal--${sealColor || 'ink'}`"
      >{{ seal }}</span>
      <div v-if="badges && badges.length" class="card-badges">
        <span
          v-for="(b, i) in badges"
          :key="i"
          class="badge"
          :class="`badge--${b.tone || 'mute'}`"
        >{{ b.text }}</span>
      </div>
    </header>

    <div class="card-body">
      <h3 class="card-title">{{ title }}</h3>
      <p v-if="description" class="card-desc">{{ description }}</p>

      <ul v-if="meta && meta.length" class="card-meta">
        <li v-for="(m, i) in meta" :key="i" class="meta-item">
          <span v-if="m.icon" class="meta-icon">{{ m.icon }}</span>
          <span>{{ m.text }}</span>
        </li>
      </ul>

      <div v-if="footer" class="card-footer-text">
        <span class="footer-stamp">{{ footer }}</span>
      </div>
    </div>

    <footer v-if="$slots.actions" class="card-actions">
      <slot name="actions" />
    </footer>
  </article>
</template>

<style scoped>
.data-card {
  display: flex;
  flex-direction: column;
  background: var(--paper-soft);
  border: 1px solid var(--rule-soft);
  border-top: 2px solid var(--ink);
  border-radius: 4px;
  transition: all 200ms ease;
  position: relative;
  overflow: hidden;
}
.data-card::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 2px;
  background: var(--vermillion);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 240ms ease;
}
.data-card:hover {
  border-color: var(--ink);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(26, 23, 20, 0.08);
}
.data-card:hover::after {
  transform: scaleX(1);
}
.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 1rem 1.125rem 0;
  gap: 0.75rem;
}
.card-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  flex-shrink: 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 1.375rem;
  font-weight: 700;
  color: var(--ink);
  background: var(--paper);
  border: 1.5px solid var(--ink);
  border-radius: 2px;
  transform: rotate(-2deg);
  box-shadow: 0 1px 0 rgba(26, 23, 20, 0.1);
}
.card-seal--vermillion { color: var(--vermillion); border-color: var(--vermillion); }
.card-seal--moss       { color: var(--moss);       border-color: var(--moss); }
.card-seal--ochre      { color: var(--ochre);      border-color: var(--ochre); }
.card-seal--indigo     { color: var(--indigo);     border-color: var(--indigo); }
.card-badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.375rem;
  max-width: 60%;
}
.badge {
  display: inline-block;
  padding: 0.1875rem 0.5rem;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  border: 1px solid var(--rule-soft);
  border-radius: 2px;
  white-space: nowrap;
}
.badge--ink         { color: var(--ink);         border-color: var(--ink); }
.badge--vermillion  { color: var(--vermillion);  border-color: var(--vermillion); background: rgba(181, 32, 42, 0.06); }
.badge--moss        { color: var(--moss);        border-color: var(--moss); }
.badge--ochre       { color: var(--ochre);       border-color: var(--ochre); background: rgba(168, 115, 38, 0.06); }
.badge--indigo      { color: var(--indigo);      border-color: var(--indigo); }
.badge--mute        { color: var(--ink-mute);    border-color: var(--rule-soft); }

.card-body {
  flex: 1;
  padding: 0.875rem 1.125rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}
.card-title {
  margin: 0;
  font-family: 'Bricolage Grotesque', system-ui, sans-serif;
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.3;
  color: var(--ink);
}
.card-desc {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--ink-mute);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-meta {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.875rem;
}
.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  font-size: 0.75rem;
  color: var(--ink-mute);
}
.meta-icon {
  color: var(--ink-faint);
  font-size: 0.875rem;
}
.card-footer-text {
  margin-top: auto;
  padding-top: 0.5rem;
  border-top: 1px dashed var(--rule-faint);
}
.footer-stamp {
  font-size: 0.6875rem;
  letter-spacing: 0.08em;
  color: var(--ink-faint);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
}

.card-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
  padding: 0.625rem 0.875rem;
  background: var(--paper);
  border-top: 1px solid var(--rule-faint);
}
.card-actions :deep(button),
.card-actions :deep(.action-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 3px;
  color: var(--ink-mute);
  cursor: pointer;
  transition: all 160ms ease;
}
.card-actions :deep(button svg),
.card-actions :deep(.action-btn svg) {
  width: 15px;
  height: 15px;
}
.card-actions :deep(button:hover),
.card-actions :deep(.action-btn:hover) {
  background: var(--paper-soft);
  border-color: var(--rule-soft);
  color: var(--ink);
}
.card-actions :deep(.action-delete:hover),
.card-actions :deep(.action-btn--danger:hover) {
  background: rgba(181, 32, 42, 0.08);
  border-color: var(--vermillion);
  color: var(--vermillion);
}
</style>