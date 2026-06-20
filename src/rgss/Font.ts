export interface FontOptions {
  name?: string;
  size?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  shadow?: boolean;
}

export class Font {
  name: string;
  size: number;
  bold: boolean;
  italic: boolean;
  color: string;
  shadow: boolean;

  constructor(options: FontOptions = {}) {
    this.name = options.name ?? 'Arial';
    this.size = options.size ?? 24;
    this.bold = options.bold ?? false;
    this.italic = options.italic ?? false;
    this.color = options.color ?? '#FFFFFF';
    this.shadow = options.shadow ?? false;
  }
}
