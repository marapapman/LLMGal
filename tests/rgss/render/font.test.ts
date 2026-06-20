import { describe, it, expect } from 'vitest';
import { Font } from '../../../src/rgss/Font';

describe('Font', () => {
  it('has default properties', () => {
    const font = new Font();
    expect(font.name).toBe('Arial');
    expect(font.size).toBe(24);
    expect(font.bold).toBe(false);
    expect(font.italic).toBe(false);
    expect(font.color).toBe('#FFFFFF');
    expect(font.shadow).toBe(false);
  });

  it('accepts custom properties', () => {
    const font = new Font({ name: 'Verdana', size: 18, bold: true, italic: true, color: '#000000', shadow: true });
    expect(font.name).toBe('Verdana');
    expect(font.size).toBe(18);
    expect(font.bold).toBe(true);
    expect(font.italic).toBe(true);
    expect(font.color).toBe('#000000');
    expect(font.shadow).toBe(true);
  });
});
