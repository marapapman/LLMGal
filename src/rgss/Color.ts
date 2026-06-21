export class Color {
  constructor(
    public red: number,
    public green: number,
    public blue: number,
    public alpha: number,
  ) {}

  clone(): Color {
    return new Color(this.red, this.green, this.blue, this.alpha);
  }
}
