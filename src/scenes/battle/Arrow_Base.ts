export class Arrow_Base {
  x = 0;
  y = 0;
  visible = true;

  moveTo(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  hide(): void {
    this.visible = false;
  }

  show(): void {
    this.visible = true;
  }
}
