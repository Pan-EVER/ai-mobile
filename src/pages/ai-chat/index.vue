<script lang="ts" setup>
import { ref } from "vue";
import { getStreamChatUrl } from "@/api/chat";
import { useNdjsonStream } from "@/composables/useNdjsonStream";
import Sender from "./components/sender/index.vue";
import BubbleList from "./components/bubble-list/index.vue";

const senderValue = ref("");
const senderRef = ref();
const bubbleItems = ref<any[]>([]);

// 添加消息 - 保持原有 BubbleList 数据结构
function addMessage(message: string, isUser: boolean) {
  const i = bubbleItems.value.length;
  const obj: any = {
    key: i,
    role: isUser ? "user" : "system",
    placement: isUser ? "end" : "start",
    isMarkdown: !isUser,
    typing: !isUser,
    content: message || "",
  };
  bubbleItems.value.push(obj);
  return obj;
}

// 封装流式处理，仅更新 BubbleList 数据，不改 UI 结构
const { isStreaming, abort, start } = useNdjsonStream({
  onDelta: (text: string) => {
    const last = bubbleItems.value[bubbleItems.value.length - 1];
    if (last && last.role === "system") {
      last.content = (last.content || "") + text;
    }
  },
  onThinking: (text: string) => {
    const last = bubbleItems.value[bubbleItems.value.length - 1];
    if (last && last.role === "system") {
      // 保留推理内容到数据结构中，UI 仍由 BubbleList 控制
      last.reasoning_content = (last.reasoning_content || "") + text;
    }
  },
  onFinish: () => {
    const last = bubbleItems.value[bubbleItems.value.length - 1];
    if (last && last.role === "system") {
      last.typing = false;
    }
  },
  onUsage: (usage: any) => {
    const last = bubbleItems.value[bubbleItems.value.length - 1];
    if (last && last.role === "system") {
      last.usage = usage;
    }
  },
  onError: (msg: string) => {
    const last = bubbleItems.value[bubbleItems.value.length - 1];
    if (last && last.role === "system") {
      last.typing = false;
      last.error = msg;
    }
  },
  onDone: () => {
    const last = bubbleItems.value[bubbleItems.value.length - 1];
    if (last && last.role === "system") {
      last.typing = false;
    }
  },
});

function onSubmit() {
  if (!senderValue.value || isStreaming.value) return;
  const userInput = senderValue.value;
  const userMessage = { role: "user", content: userInput };

  // 1) 追加用户消息
  addMessage(userInput, true);
  senderValue.value = "";

  // 2) 追加 AI 占位消息（BubbleList 自行处理 markdown/typing 展示）
  addMessage("", false);

  // 3) 启动流式请求
  start(getStreamChatUrl(), userMessage);
}

// 可选：中断当前流
function stopStreaming() {
  abort();
}
</script>

<template>
  <div class="chat-container">
    <div class="chat-list">
      <BubbleList :list="bubbleItems" />
    </div>
    <Sender
      ref="senderRef"
      v-model:value="senderValue"
      class="chat-sender"
      @submit="onSubmit"
    />
  </div>
</template>

<style scoped lang="less">
.chat-container {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  height: calc(100vh - 80px);
  padding: 0 10px;
  overflow-anchor: none;

  .chat-list {
    flex: 1 1 auto;
    min-height: 0; // 允许内部滚动容器缩放以触发滚动
    width: 100%;
    overflow: hidden; // 由内部的 BubbleList 控制滚动
  }

  .chat-sender {
    width: 100%;
  }
}
</style>

<route lang="json5">
{
  name: "AiChat",
}
</route>
