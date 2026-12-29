# Moss Switch

[在线试玩](https://zanllp.github.io/moss-switch/) · [English](./README.md)

把水滴向右拖，苔藓返绿，三叶草和雏菊逐渐展开。往左拖，花头低垂，草叶枯黄。花草、投影和水滴折射都由 WebGL 2 实时绘制，不加载图片或模型。

```sh
npm install moss-switch
```

根据项目选一个入口。原生组件没有运行时依赖，React 和 Vue 适配器各自使用项目中已有的框架。

## React

```tsx
'use client';

import { useState } from 'react';
import { MossSwitch } from 'moss-switch/react';

export default function Garden() {
  const [watered, setWatered] = useState(true);

  return (
    <MossSwitch
      aria-label="给花园浇水"
      checked={watered}
      onChange={setWatered}
      style={{ width: 'min(80vw, 420px)' }}
    />
  );
}
```

支持 React 18 及以上版本。`onChange` 依次收到新的布尔值和原始 DOM 事件。`ref` 指向原生元素。如果希望组件自行管理状态，省略 `checked`，用 `defaultChecked` 指定初始值。

## Vue 3

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { MossSwitch } from 'moss-switch/vue';

const watered = ref(true);
</script>

<template>
  <MossSwitch
    v-model="watered"
    aria-label="给花园浇水"
    style="width: min(80vw, 420px)"
  />
</template>
```

支持 Vue 3.3 及以上版本。`v-model` 绑定 `modelValue` 和 `update:modelValue`。`@change` 依次收到新的布尔值和原始 DOM 事件。也可以省略 `v-model`，只设置 `default-checked`。

同一个 TypeScript 工程中同时使用 React 和 Vue 时，推荐 [Vue 3.4 及以上版本](https://blog.vuejs.org/posts/vue-3-4#global-jsx-namespace)，以免两套框架的全局 JSX 类型发生冲突。

## 原生 HTML

把 [moss-switch.js](./moss-switch.js) 复制到页面所在目录，引入脚本即可。如果项目使用打包器，可以改用 `import 'moss-switch'` 注册组件。

```html
<script defer src="./moss-switch.js"></script>
<moss-switch checked aria-label="给花园浇水"></moss-switch>
```

- 支持点击、拖动、空格、回车和左右方向键。
- `checked` 表示开启，`disabled` 表示禁用。原生 HTML 中要关闭开关，移除 `checked` 属性即可。
- 用户操作会依次触发 `input` 和 `change`。直接设置 `element.checked` 不会触发事件。
- 只需设置 CSS 宽度，草床按 636:292 自动缩放。蕨叶与阴影会伸出点击区域，外层容器需要留出空间。
- 两个适配器均可在服务端渲染标签，实际画面需要浏览器支持 WebGL 2。

## 本地运行

直接打开 `index.html` 即可试玩。使用 Node.js 22 或更高版本执行以下命令可以编译适配器并运行测试。

```sh
npm ci
npx playwright install chromium
npm test
```

[MIT 许可证](./LICENSE)

## 原型灵感

原型来自抖音作者 **@高亮一下 sorghum** 的《拟物交互实验》第 12 集。滑块是一滴水，轨道是一小片苔藓。打开开关，就像给一座小花园浇水。

在[演示页](https://zanllp.github.io/moss-switch/)里，先关掉开关，再把水滴往右拖到一半。水滴滑过的地方，苔藓已经返绿，雏菊也开了。前方的草还是枯黄的。

<img src="https://raw.githubusercontent.com/zanllp/moss-switch/refs/heads/main/docs/douyin-reference.png" width="480" alt="抖音作者 @高亮一下 sorghum 的视频完整截图，水滴左侧的苔藓上开着雏菊，右侧的草仍然枯黄">

*上图为抖音视频的完整截图，仅作设计参考。组件中的花草和水滴均由 WebGL 2 实时绘制。*
