import { WindowBase } from './WindowBase';

export class WindowHelp extends WindowBase {
  text: string;
  text2: string;
  private _line_height = 24;

  constructor(x: number, y: number, width: number, height: number) {
    super(x, y, width, height);
    this.text = '';
    this.text2 = '';
  }

  set_text(text1: string, text2?: string): void {
    this.text = text1;
    this.text2 = text2 || '';
    this.refresh();
  }

  clear(): void {
    this.text = '';
    this.text2 = '';
    this.refresh();
  }

  refresh(): void {
    super.refresh();
    this.draw_text_content();
    this._syncPhaserText();
  }

  private draw_text_content(): void {
    if (this.text) {
      this.contents.draw_text(
        16,
        8,
        this.width - 32,
        this._line_height,
        this.text,
        { align: 'left' }
      );
    }
    
    if (this.text2) {
      this.contents.draw_text(
        16,
        8 + this._line_height,
        this.width - 32,
        this._line_height,
        this.text2,
        { align: 'left' }
      );
    }
  }
}
