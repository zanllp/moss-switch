# Moss Switch

[Play with the switch](https://zanllp.github.io/moss-switch/) · [中文说明](https://github.com/zanllp/moss-switch/blob/main/README.zh-CN.md)

Drag a drop of water across a miniature garden. Moss turns green, clover opens, and daisies rise as the water passes. Pull the drop back to watch the flowers fold.

The garden, shadows and refracting water are generated in WebGL 2. The component loads no images or external assets.

```sh
npm install moss-switch
```

Pick one entry point. The native component has no runtime dependencies. The React and Vue adapters use the framework already installed in your app.

## React

```tsx
'use client';

import { useState } from 'react';
import { MossSwitch } from 'moss-switch/react';

export default function Garden() {
  const [watered, setWatered] = useState(true);

  return (
    <MossSwitch
      aria-label="Water the garden"
      checked={watered}
      onChange={setWatered}
      style={{ width: 'min(80vw, 420px)' }}
    />
  );
}
```

In React 18+, `onChange` receives the next boolean and the original DOM event. The forwarded ref points to the native element. For an uncontrolled switch, omit `checked` and use `defaultChecked`.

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
    aria-label="Water the garden"
    style="width: min(80vw, 420px)"
  />
</template>
```

In Vue 3.3+, `v-model` binds `modelValue` and `update:modelValue`. The optional `@change` listener receives the next boolean and the native event. Use `default-checked` without `v-model` for an uncontrolled switch.

If React and Vue share a TypeScript project, use [Vue 3.4 or later](https://blog.vuejs.org/posts/vue-3-4#global-jsx-namespace) to avoid conflicting global JSX types.

## Native HTML

Copy [moss-switch.js](https://github.com/zanllp/moss-switch/blob/main/moss-switch.js) next to your page. You can open the page directly from disk.

```html
<script defer src="./moss-switch.js"></script>
<moss-switch checked aria-label="Water the garden"></moss-switch>
```

With a bundler, use `import 'moss-switch'` instead of the script tag.

```ts
import 'moss-switch';

const garden = document.querySelector('moss-switch')!;
garden.addEventListener('change', () => console.log(garden.checked));
```

## Behavior and sizing

- Click or drag to toggle. With keyboard focus, use Space, Enter, or the left and right arrow keys.
- `checked` means green with the drop on the right. Remove the attribute for dry soil. Both `checked` and `disabled` are boolean attributes.
- User changes fire native `input` and `change` events. Assigning `element.checked` in code is silent.
- Set the CSS width and leave the height automatic. The track has a 636:292 ratio. Leave space for the fern tips and shadows, which extend beyond its hit area.
- The adapters support server rendering. The garden is drawn in the browser and requires **WebGL 2**. Include a descriptive `aria-label` or `aria-labelledby` in your app.

## Development

Open `index.html` for the standalone demo. To rebuild the TypeScript adapters and run the browser tests, use Node.js 22+.

```sh
npm ci
npx playwright install chromium
npm test
```

Set `PLAYWRIGHT_CHANNEL=msedge` to use a local installation of Microsoft Edge instead of Playwright's Chromium.

## License

[MIT](https://github.com/zanllp/moss-switch/blob/main/LICENSE)

## Design inspiration

In episode 12 of *拟物交互实验* on Douyin, **@高亮一下 sorghum** shared the switch that inspired Moss Switch. It had a drop of water for a thumb and a strip of moss for a track. Turning it on felt like watering a tiny garden.

In the [live demo](https://zanllp.github.io/moss-switch/), turn the switch off, then drag the drop halfway to the right. Behind it, the moss turns green and the daisies open. The grass ahead is still dry.

<img src="https://raw.githubusercontent.com/zanllp/moss-switch/refs/heads/main/docs/douyin-reference.png" width="480" alt="Full screenshot of a Douyin video by @高亮一下 sorghum showing a water drop between flowering moss on the left and dry grass on the right">

*Full screenshot of the Douyin video, included for reference only. The component draws the garden and water in real time with WebGL 2.*
