import { describe, it, expect } from 'vitest';
import { WindowBase, WindowSelectable, WindowCommand, WindowHelp, Window_StudyProgress } from '../../../src/rgss/window';

describe('Window exports', () => {
  it('exports all window classes', () => {
    expect(WindowBase).toBeDefined();
    expect(WindowSelectable).toBeDefined();
    expect(WindowCommand).toBeDefined();
    expect(WindowHelp).toBeDefined();
    expect(Window_StudyProgress).toBeDefined();
  });
});
