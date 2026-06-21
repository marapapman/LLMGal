export const keymap: Record<string, string> = {
  // RMXP action keys (letters closest to the defaults used by many RMXP games)
  KeyZ: 'A',
  KeyX: 'B',
  Escape: 'B',
  Enter: 'C',
  NumpadEnter: 'C',
  Space: 'C',
  KeyA: 'X',
  KeyS: 'Y',
  KeyD: 'Z',
  KeyQ: 'L',
  PageUp: 'L',
  KeyW: 'R',
  PageDown: 'R',

  // Directional keys
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',

  // Modifiers (exposed as their own RMXP-style symbols)
  ShiftLeft: 'SHIFT',
  ShiftRight: 'SHIFT',
  ControlLeft: 'CTRL',
  ControlRight: 'CTRL',
  AltLeft: 'ALT',
  AltRight: 'ALT',

  // Editing keys
  Backspace: 'BACKSPACE',
};

export const rmxpKeys = Array.from(new Set(Object.values(keymap)));

export function normalizeKey(key: string): string {
  return key.startsWith(':') ? key.slice(1) : key;
}
