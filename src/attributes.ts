import '../moss-switch.js';

// Keep server markup in sync with what the custom element sets on connection.
// A false boolean attribute must be absent, including in React 18.
export function attributes(checked: boolean, disabled: boolean) {
  return {
    checked: checked || undefined,
    disabled: disabled || undefined,
    role: 'switch',
    'aria-checked': String(checked),
    'aria-disabled': String(disabled),
    tabindex: disabled ? -1 : 0,
  };
}
