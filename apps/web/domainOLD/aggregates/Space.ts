export class Space {
  constructor(
    public readonly id: number,
    public readonly name: string
  ) {}

  static create(id: number, name: string): Space {
    return new Space(id, name);
  }
}