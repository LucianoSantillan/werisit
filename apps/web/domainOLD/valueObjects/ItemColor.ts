export class ItemColor {
  private readonly id: number;
  private readonly name: string;

  constructor(id: number, name: string) {
    if (!id) {
      throw new Error("ItemColor id cannot be empty.");
    }
    if (!name) {
      throw new Error("ItemColor name cannot be empty.");
    }

    this.id = id;
    this.name = name;
  }

  public getId(): number {
    return this.id;
  }

  public getName(): string {
    return this.name;
  }

  public equals(other: ItemColor): boolean {
    return this.id === other.id && this.name === other.name;
  }
}