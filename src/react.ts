'use client';

import {
  createElement,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';
import type { MossSwitchElement } from '../moss-switch.js';
import { attributes } from './attributes.js';

export type { MossSwitchElement } from '../moss-switch.js';

export interface MossSwitchProps
  extends Omit<HTMLAttributes<MossSwitchElement>, 'children' | 'onChange' | 'role' | 'aria-checked' | 'aria-disabled' | 'tabIndex'> {
  /** Provide this for a controlled switch. */
  checked?: boolean;
  /** Initial value for an uncontrolled switch. */
  defaultChecked?: boolean;
  disabled?: boolean;
  /** Fired only for user changes, with the next value and original DOM event. */
  onChange?: (checked: boolean, event: Event) => void;
}

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const MossSwitch = forwardRef<MossSwitchElement, MossSwitchProps>(function MossSwitch(
  { checked, defaultChecked = false, disabled = false, onChange, className, ...rest },
  forwardedRef
) {
  const node = useRef<MossSwitchElement>(null);
  const [local, setLocal] = useState(defaultChecked);
  const propsRef = useRef({ checked, onChange });

  useImperativeHandle(forwardedRef, () => node.current!, []);
  useClientLayoutEffect(() => {
    propsRef.current = { checked, onChange };
  }, [checked, onChange]);

  // Listen to the element directly. React's synthetic change event is
  // specialized for built-in form controls.
  useClientLayoutEffect(() => {
    const el = node.current!;
    const handleChange = (event: Event) => {
      const next = el.checked;
      const props = propsRef.current;
      if (props.checked === undefined) setLocal(next);
      props.onChange?.(next, event);
      if (props.checked !== undefined) {
        // The parent may decline the request or defer updating its state.
        queueMicrotask(() => {
          const value = propsRef.current.checked;
          if (node.current === el && value !== undefined) el.checked = value;
        });
      }
    };
    el.addEventListener('change', handleChange);
    return () => el.removeEventListener('change', handleChange);
  }, []);

  return createElement('moss-switch', {
    ...rest,
    ...attributes(checked ?? local, disabled),
    class: className,
    ref: node,
    'aria-label': rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : 'Moss switch'),
  });
});
