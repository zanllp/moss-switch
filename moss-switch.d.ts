/** The native <moss-switch>. Setting its properties does not emit user input. */
export interface MossSwitchElement extends HTMLElement {
  checked: boolean;
  disabled: boolean;
}

declare global {
  interface HTMLElementTagNameMap {
    'moss-switch': MossSwitchElement;
  }
}
