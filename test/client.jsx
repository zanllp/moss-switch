import React, { StrictMode, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createApp, createSSRApp, h, ref } from 'vue';
import { MossSwitch as ReactSwitch } from 'moss-switch/react';
import { MossSwitch as VueSwitch } from 'moss-switch/vue';

// Exercise both adapters in one bundle, including custom element registration.
window.mount = (framework, mode, hydrate) => {
  const container = document.querySelector('#app');
  const controlled = mode !== 'uncontrolled';
  window.events = [];
  window.record = (value, event) => window.events.push([value, event.type]);
  const attrs = { 'aria-label': 'Garden', disabled: mode === 'disabled' };

  if (framework === 'react') {
    function Example() {
      const [value, setValue] = useState(true);
      window.setValue = setValue;
      function onChange(next, event) {
        window.record(next, event);
        if (mode === 'controlled') setValue(next);
      }
      return (
        <ReactSwitch
          {...attrs}
          className="example"
          ref={node => { window.element = node; }}
          checked={controlled ? value : undefined}
          defaultChecked={controlled ? undefined : true}
          onChange={onChange}
        />
      );
    }
    const child = <StrictMode><Example /></StrictMode>;
    if (hydrate) hydrateRoot(container, child);
    else createRoot(container).render(child);
  } else {
    const app = (hydrate ? createSSRApp : createApp)({
      setup() {
        const value = ref(true);
        window.setValue = next => { value.value = next; };
        return () => h(VueSwitch, {
          ...attrs,
          class: 'example',
          modelValue: controlled ? value.value : undefined,
          defaultChecked: controlled ? undefined : true,
          'onUpdate:modelValue': next => { if (mode === 'controlled') value.value = next; },
          onChange: window.record,
        });
      },
    });
    app.mount(container);
  }
};
