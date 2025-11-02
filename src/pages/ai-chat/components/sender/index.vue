<script lang="ts" setup>
import { computed } from "vue";
import { Brush, Promotion } from "@element-plus/icons-vue";

const props = withDefaults(
  defineProps<{
    value: string;
    placeholder?: string;
    clearable?: boolean;
    disabled?: boolean;
  }>(),
  {
    placeholder: "请输入内容",
    clearable: true,
    disabled: false,
  },
);

const emits = defineEmits<{
  (e: "update:value", v: string): void;
  (e: "submit", v: string): void;
  (e: "clear", v: string): void;
  (e: "cancle", v: string): void;
}>();

const internalValue = computed({
  get: () => props.value,
  set: (v: string) => {
    if (props.disabled) return;
    emits("update:value", v);
  },
});

function handleSubmit() {
  if (props.disabled) return;
  emits("submit", internalValue.value);
}

function handleClear() {
  if (props.disabled) return;
  emits("clear", internalValue.value);
  emits("update:value", "");
}

function handleFocus() {
  if (props.disabled) return;
  emits("cancle", internalValue.value);
}
</script>

<template>
  <div class="ai-sender" :class="{ disabled: props.disabled }">
    <div class="ai-sender__field-wrap">
      <!-- 使用 Vant Field 作为输入框 -->
      <van-field
        v-model="internalValue"
        :placeholder="props.placeholder"
        :disabled="props.disabled"
        rows="1"
        :autosize="{ maxHeight: 70 }"
        type="textarea"
        @focus="handleFocus"
        class="ai-sender__field"
      />
    </div>

    <div class="ai-sender__actions">
      <!-- 清空按钮 -->
      <button
        v-if="props.clearable"
        class="ai-sender__btn ai-sender__btn--clear"
        :disabled="props.disabled"
        @click="handleClear"
      >
        <Brush />
      </button>

      <!-- 发送按钮 -->
      <button
        class="ai-sender__btn ai-sender__btn--submit"
        :disabled="props.disabled || !internalValue"
        @click="handleSubmit"
      >
        <Promotion />
      </button>
    </div>
  </div>
</template>

<style scoped lang="less">
.ai-sender {
  @theme-color: #409eff;

  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;

  &.disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* 聚焦时边框颜色为主题色 */
  &:focus-within {
    border-color: var(--theme-color, #409eff);
    box-shadow: 0 0 0 2px fade(@theme-color, 10%);
  }
}

.ai-sender__field-wrap {
  flex: 1;
}

.ai-sender__field :deep(.van-field__control) {
  font-size: 14px;
}

.ai-sender__actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ai-sender__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 4px;
  border-radius: 50%;
  border: 1px solid #e5e7eb;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    border-color: var(--theme-color, #409eff);
    color: var(--theme-color, #409eff);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.ai-sender__btn--submit {
  color: #409eff;
  border-color: #409eff33;
}

.ai-sender__btn--clear {
  color: #909399;
  font-size: 12px;
  rotate: 180deg;
}
</style>
