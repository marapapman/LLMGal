export class Tone {
  constructor(
    public red: number,
    public green: number,
    public blue: number,
    public gray: number,
  ) {}

  clone(): Tone {
    return new Tone(this.red, this.green, this.blue, this.gray);
  }
}
