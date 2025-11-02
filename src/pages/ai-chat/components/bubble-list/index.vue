<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Bubble from '../bubble/index.vue'

const props = withDefaults(
  defineProps<{
    list?: Array<{
      key?: string
      content?: string
      placement?: 'start' | 'end'
      maxWidth?: string
      loading?: boolean
      isMarkdown?: boolean
      typing?:boolean
    }>
  }>(),
  {
    list: () => [],
  },
)

const scrollContainer = ref<HTMLElement | null>(null)
const showBackButton = ref(false)
const TOLERANCE = 30
const contentResizeObserver = ref<ResizeObserver | null>(null)
const containerResizeObserver = ref<ResizeObserver | null>(null)

// 是否自动粘底（用户未主动上滚则保持 true）
const autoStick = ref(true)
let programmaticScrolling = false

function isAtBottom() {
  const el = scrollContainer.value
  if (!el) return true
  return el.scrollTop + el.clientHeight >= el.scrollHeight - TOLERANCE
}

function updateBackButton() {
  const el = scrollContainer.value
  if (!el) {
    showBackButton.value = false
    return
  }
  // 仅在非粘底模式且不在底部时显示按钮，防止跟随中闪烁
  showBackButton.value = !autoStick.value && !isAtBottom()
}

function smoothScrollToBottom() {
  const el = scrollContainer.value
  if (!el) return
  programmaticScrolling = true
  el.scrollTo({
    top: el.scrollHeight,
    behavior: 'smooth',
  })
}

function handleScroll() {
  const el = scrollContainer.value
  if (!el) return

  // 程序触发的滚动：到达底部后结束程序滚动状态
  if (programmaticScrolling) {
    if (isAtBottom()) {
      programmaticScrolling = false
    }
    updateBackButton()
    return
  }

  // 用户滚动：若已回到底部，重新开启自动粘底
  if (isAtBottom()) {
    autoStick.value = true
  }
  updateBackButton()
}

watch(
  () => props.list.length,
  async () => {
    await nextTick()
    if (autoStick.value) {
      smoothScrollToBottom()
    } else {
      updateBackButton()
    }
    // 列表长度变化后，重新监听最后一个气泡内容
    attachObserverToLastBubble()
  },
  { immediate: true },
)

onMounted(() => {
  updateBackButton()
  window.addEventListener('resize', handleWindowResize)
  // 初次挂载后监听最后一个气泡内容尺寸变化
  nextTick(() => {
    attachObserverToLastBubble()
    attachObserverToContainer()
    attachUserInteractionListeners()
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleWindowResize)
  if (contentResizeObserver.value) {
    contentResizeObserver.value.disconnect()
    contentResizeObserver.value = null
  }
  if (containerResizeObserver.value) {
    containerResizeObserver.value.disconnect()
    containerResizeObserver.value = null
  }
  detachUserInteractionListeners()
})

defineExpose({
  scrollToBottom: () => {
    autoStick.value = true
    smoothScrollToBottom()
  },
})

function attachObserverToLastBubble() {
  const container = scrollContainer.value
  if (!container) return

  // 清理旧观察器
  if (contentResizeObserver.value) {
    contentResizeObserver.value.disconnect()
    contentResizeObserver.value = null
  }

  // 查找最后一个气泡内容节点
  const nodes = container.querySelectorAll('.m-bubble .m-bubble-content')
  const last = nodes[nodes.length - 1] as HTMLElement | undefined
  if (!last) return

  contentResizeObserver.value = new ResizeObserver(() => {
    // 仅在自动粘底开启时跟随，避免打断查看历史
    if (autoStick.value) {
      smoothScrollToBottom()
    } else {
      updateBackButton()
    }
  })
  contentResizeObserver.value.observe(last)
}

function attachObserverToContainer() {
  const container = scrollContainer.value
  if (!container) return

  if (containerResizeObserver.value) {
    containerResizeObserver.value.disconnect()
    containerResizeObserver.value = null
  }

  containerResizeObserver.value = new ResizeObserver(() => {
    // Sender 高度变化会引起容器尺寸变化，若自动粘底则保持跟随
    if (autoStick.value) {
      smoothScrollToBottom()
    } else {
      updateBackButton()
    }
  })
  containerResizeObserver.value.observe(container)
}

function handleWindowResize() {
  if (autoStick.value) {
    smoothScrollToBottom()
  } else {
    updateBackButton()
  }
}

function attachUserInteractionListeners() {
  const el = scrollContainer.value
  if (!el) return
  // 用户滚动交互时关闭自动粘底
  el.addEventListener('wheel', onUserScroll, { passive: true })
  el.addEventListener('touchmove', onUserScroll, { passive: true })
}

function detachUserInteractionListeners() {
  const el = scrollContainer.value
  if (!el) return
  el.removeEventListener('wheel', onUserScroll)
  el.removeEventListener('touchmove', onUserScroll)
}

function onUserScroll() {
  autoStick.value = false
  updateBackButton()
}
</script>

<template>
  <div class="m-bubble-list-wrapper">
    <div ref="scrollContainer" class="m-bubble-list" @scroll="handleScroll">
      <Bubble
        v-for="(item, idx) in props.list"
        :key="item.key || idx"
        :content="item.content"
        :placement="item.placement || 'start'"
        :max-width="item.maxWidth || '500px'"
        :loading="item.loading || false"
        :is-markdown="item.isMarkdown || false"
        :typing="item.typing"
      />
    </div>

    <button
      v-if="showBackButton"
      class="m-back-to-bottom"
      @click="smoothScrollToBottom"
      aria-label="Back to bottom"
    >
      <svg
        class="icon"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 16l-6-6h12l-6 6z"></path>
      </svg>
    </button>
  </div>
</template>

<style scoped lang="less">
.m-bubble-list-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}

.m-bubble-list {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 8px 12px;
  box-sizing: border-box;
}

.m-back-to-bottom {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  color: #ffffff;
  background: linear-gradient(180deg, #5b8cff 0%, #3b6de5 100%);
  box-shadow: 0 6px 12px rgba(59, 109, 229, 0.35);
  cursor: pointer;
}
.m-back-to-bottom:active {
  transform: translateX(-50%) scale(0.98);
}
.m-back-to-bottom .icon {
  display: block;
}
</style>
