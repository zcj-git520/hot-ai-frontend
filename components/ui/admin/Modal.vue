<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="modelValue"
        class="modal-overlay"
        :class="`modal-overlay--${theme}`"
        @click.self="handleClose"
      >
        <Transition name="modal-scale" appear>
          <div
            class="modal-container"
            :class="`modal-container--${theme}`"
            v-if="modelValue"
            :style="{ maxWidth: sizeClasses[size] }"
          >
            <!-- Header -->
            <div class="modal-header" :class="`modal-header--${theme}`">
              <h3 class="modal-title" :class="`modal-title--${theme}`">{{ title }}</h3>
              <button @click="handleClose" class="modal-close" :class="`modal-close--${theme}`">
                <span>&times;</span>
              </button>
            </div>

            <!-- Body -->
            <div class="modal-body" :class="`modal-body--${theme}`">
              <slot />
            </div>

            <!-- Footer -->
            <div v-if="$slots.footer" class="modal-footer" :class="`modal-footer--${theme}`">
              <slot name="footer" />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: boolean
  title: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  theme?: 'dark' | 'paper'
}>(), {
  size: 'md',
  theme: 'dark'
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const handleClose = () => {
  emit('update:modelValue', false)
}

const sizeClasses = {
  sm: '520px',
  md: '640px',
  lg: '800px',
  xl: '1000px'
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.modal-overlay--dark {
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(2px);
}
.modal-overlay--paper {
  background: rgba(28, 26, 22, 0.45);
  backdrop-filter: blur(3px);
}

.modal-container {
  width: 100%;
  max-width: 520px;
  max-height: 85vh;
  overflow: hidden;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);
}
.modal-container--dark {
  background: #1a1a2e;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
}
.modal-container--paper {
  background: var(--paper, #f7f2e7);
  color: var(--ink, #1c1a16);
  border: 1px solid var(--rule-soft, #d9d0bc);
  border-top: 2px solid var(--ink, #1c1a16);
  border-radius: 4px;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', serif;
  box-shadow: 0 8px 24px rgba(28, 26, 22, 0.18);
}

/* Header */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
}
.modal-header--dark {
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.modal-header--paper {
  border-bottom: 1px solid var(--rule-soft, #d9d0bc);
  background: var(--paper-soft, #efe8d6);
}

.modal-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
.modal-title--dark {
  font-family: 'Bricolage Grotesque', system-ui, sans-serif;
  color: #ffffff;
}
.modal-title--paper {
  font-family: 'Noto Serif SC', 'Source Han Serif SC', serif;
  font-size: 0.9375rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--ink, #1c1a16);
}

.modal-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.15s ease;
}
.modal-close--dark {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  color: #c0c0cc;
}
.modal-close--dark:hover {
  background: rgba(239, 68, 68, 0.15);
  border-color: rgba(239, 68, 68, 0.3);
  color: #ef4444;
}
.modal-close--paper {
  background: transparent;
  border: 1px solid var(--rule-soft, #d9d0bc);
  border-radius: 3px;
  color: var(--ink-mute, #6b6657);
  font-size: 1.125rem;
  line-height: 1;
}
.modal-close--paper:hover {
  background: var(--vermillion, #b5202a);
  border-color: var(--vermillion, #b5202a);
  color: var(--paper, #f7f2e7);
}

/* Body */
.modal-body {
  padding: 1.25rem;
  overflow-y: auto;
  max-height: calc(85vh - 120px);
}
.modal-body--paper {
  color: var(--ink, #1c1a16);
}

/* Footer */
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 0.875rem 1.25rem;
}
.modal-footer--dark {
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}
.modal-footer--paper {
  background: var(--paper-soft, #efe8d6);
  border-top: 1px solid var(--rule-soft, #d9d0bc);
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.15s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-scale-enter-active {
  transition: all 0.2s ease;
}

.modal-scale-leave-active {
  transition: all 0.15s ease;
}

.modal-scale-enter-from,
.modal-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
