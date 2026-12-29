import { defineComponent, h, nextTick, ref, type DefineComponent } from 'vue';
import type { MossSwitchElement } from '../moss-switch.js';
import { attributes } from './attributes.js';

export type { MossSwitchElement } from '../moss-switch.js';

export interface MossSwitchProps {
  modelValue?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean, event: Event) => void;
  'onUpdate:modelValue'?: (checked: boolean) => void;
}

export const MossSwitch: DefineComponent<MossSwitchProps> = defineComponent({
  name: 'MossSwitch',
  inheritAttrs: false,
  props: {
    // An omitted Boolean prop normally becomes false in Vue. Keep undefined
    // distinct so a bare <MossSwitch /> can own its value.
    modelValue: { type: Boolean, default: undefined },
    defaultChecked: Boolean,
    disabled: Boolean,
  },
  emits: {
    'update:modelValue': (_checked: boolean) => true,
    change: (_checked: boolean, _event: Event) => true,
  },
  setup(props, { attrs, emit }) {
    const local = ref(props.defaultChecked ?? false);

    function handleChange(event: Event) {
      const el = event.currentTarget as MossSwitchElement;
      const next = el.checked;
      if (props.modelValue === undefined) local.value = next;
      emit('update:modelValue', next);
      emit('change', next, event);
      if (props.modelValue !== undefined) {
        nextTick(() => {
          if (el.isConnected && props.modelValue !== undefined) el.checked = props.modelValue;
        });
      }
    }

    return () =>
      h('moss-switch', {
        ...attrs,
        ...attributes(props.modelValue ?? local.value, props.disabled ?? false),
        'aria-label': attrs['aria-label'] ?? (attrs['aria-labelledby'] ? undefined : 'Moss switch'),
        onChange: handleChange,
      });
  },
});
