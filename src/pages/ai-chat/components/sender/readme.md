## 需求概述

你需要完成一个移动端H5的AI对话助手的输入组件，可参考element-plus-x的sender组件，但是不必封装如此多的功能，只需实现我需要的功能

## 具体描述

- 输入框，使用vant ui的Field 输入框组件
- 发送按钮，点击后触发发送事件，使用@element-plus/icons-vue的Promotion 图标
- 清空内容的按钮，点击后清空输入框内容，使用@element-plus/icons-vue的Paperclip图标
- 输入框聚焦后，边框颜色变化为主题颜色

## 参数设计

- `v-model:value`，输入框的绑定值
- `@submit`，发送按钮点击事件，参数为输入框的值
- `@clear`，清空内容的按钮点击事件，参数为输入框的值
- `@cancle`，输入框聚焦事件，参数为输入框的值
