## 需求概述

你需要完成一个移动端H5的AI对话助手的消息气泡组件，可参考element-plus-x的Bubble组件和TypeWriter组件，但是不必封装如此多的功能，只需实现我需要的功能

## 具体描述

- 可控制是否使用markdown渲染，默认不使用，markdown渲染使用markdown-it库
- 打字机输出的效果，可参考element-plus-x的TypeWriter组件

## 参数设计

- `content`，消息内容，默认空字符串
- `placement`，消息位置，可选值为`start`和`end`，默认`start`
- `maxWidth`，最大宽度，默认`500px`
- `loading`， 是否加载中，默认`false`
- `isMarkdown`， 是否使用markdown渲染，默认`false`
