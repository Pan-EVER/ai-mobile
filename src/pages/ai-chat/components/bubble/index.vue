<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import MarkdownIt from 'markdown-it'

const props = withDefaults(
  defineProps<{
    content?: string
    placement?: 'start' | 'end'
    maxWidth?: string
    loading?: boolean
    isMarkdown?: boolean
    typing?: boolean
  }>(),
  {
    content: '',
    placement: 'start',
    maxWidth: '500px',
    loading: false,
    isMarkdown: false,
    typing: false,
  },
)

// 简化版 markdown-it，支持基础渲染
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: true,
})

// 打字机相关状态
const typingIndex = ref(0)
const isTyping = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

// 简化的打字机配置
const TYPING_STEP = 2
const TYPING_INTERVAL = 40

// 处理打字机效果
const displayed = computed(() => {
  const src = props.content || ''
  // 非打字机或为空，直接返回完整内容
  if (!props.typing || !isTyping.value || props.loading) {
    return src
  }
  return src.slice(0, typingIndex.value)
})

// 渲染最终内容（支持 markdown）
const renderedContent = computed(() => {
  const text = displayed.value || ''
  if (!props.isMarkdown) {
    return text
  }
  return md.render(text)
})

function startTyping(reset = false) {
  clearTimer()
  const contentLen = (props.content || '').length
  // 未开启打字机或内容为空/loading：不启动打字机，直接展示完整内容
  if (!props.typing || !contentLen || props.loading) {
    isTyping.value = false
    typingIndex.value = contentLen
    return
  }
  isTyping.value = true
  if (reset) {
    typingIndex.value = 0
  }
  else {
    // 若内容扩展，保持当前进度不重置
    typingIndex.value = Math.min(typingIndex.value, contentLen)
  }

  const typeNext = () => {
    const currentLen = (props.content || '').length
    typingIndex.value += TYPING_STEP
    if (typingIndex.value >= currentLen) {
      typingIndex.value = currentLen
      finishTyping()
      return
    }
    timer = setTimeout(typeNext, TYPING_INTERVAL)
  }

  timer = setTimeout(typeNext, TYPING_INTERVAL)
}

function finishTyping() {
  isTyping.value = false
  typingIndex.value = (props.content || '').length
  clearTimer()
}

function clearTimer() {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

// 监听内容变化，触发打字机
watch(
  () => props.content,
  (newVal, oldVal) => {
    // 如果 loading 中，不触发打字机
    if (props.loading || !props.typing) {
      // 关闭或未启用打字机模式：直接展示完整内容
      isTyping.value = false
      typingIndex.value = (newVal || '').length
      return
    }

    // 新内容不是旧内容的前缀则重置（说明替换了内容而不是追加）
    const shouldReset = !oldVal || !newVal?.startsWith(oldVal || '')
    if (shouldReset) {
      startTyping(true)
      return
    }

    // 追加内容：若当前未在打字，则从当前进度继续，不重置
    if (!isTyping.value) {
      startTyping(false)
    }
  },
  { immediate: true },
)

// 监听 typing 开关变化：关闭时立即展示完整内容；开启时按当前进度继续
watch(
  () => props.typing,
  (enabled) => {
    if (!enabled) {
      isTyping.value = false
      typingIndex.value = (props.content || '').length
      clearTimer()
      return
    }
    // 开启时，若内容存在则继续打字效果
    if ((props.content || '').length) {
      startTyping(false)
    }
  },
)

onUnmounted(() => {
  clearTimer()
})
</script>

<template>
  <div
    class="m-bubble"
    :class="{ 'm-bubble-start': props.placement === 'start', 'm-bubble-end': props.placement === 'end' }"
    :style="{ '--bubble-max-width': props.maxWidth }"
  >
    <div
      class="m-bubble-content"
      :class="{ 'm-bubble-loading': props.loading }"
    >
      <!-- 加载中样式 -->
      <div v-if="props.loading" class="m-bubble-loading-wrap">
        <span v-for="i in 3" :key="i" class="dot" :style="{ animationDelay: `${(i - 1) * 0.2}s` }" />
      </div>

      <!-- 普通文本或 markdown 文本 -->
      <div v-else>
        <div v-if="!props.isMarkdown" class="m-bubble-text">{{ renderedContent }}</div>
        <div v-else class="m-bubble-text markdown-body" v-html="renderedContent" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.m-bubble {
  display: flex;
  width: 100%;
  margin: 8px 0;
}

.m-bubble-start {
  justify-content: flex-start;
}
.m-bubble-end {
  justify-content: flex-end;
}

.m-bubble-content {
  max-width: var(--bubble-max-width, 500px);
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.6;
  color: #333;
  background-color: #f7f8fa;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.m-bubble-start .m-bubble-content {
  border-bottom-left-radius: 4px;
}
.m-bubble-end .m-bubble-content {
  border-bottom-right-radius: 4px;
  background-color: #eaf3ff;
}

.m-bubble-text {
  white-space: pre-wrap;
  word-break: break-word;
}

/* 加载状态 */
.m-bubble-loading-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.m-bubble-loading-wrap .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: #c0c4cc;
  animation: dot-bounce 1s infinite ease-in-out;
}
@keyframes dot-bounce {
  0%,
  80%,
  100% {
    transform: scale(0);
    opacity: 0.6;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* 简化版 markdown 样式占位，可根据全局主题覆盖 */
.markdown-body {
  background-color: transparent;
}
</style>
