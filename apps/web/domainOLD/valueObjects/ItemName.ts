import { Result } from "@/shared/Result";

export const VALIDATIONS = {
  ITEM_NAME_REQUIRED: "ITEM_NAME_REQUIRED",
};

export class ItemName {
  private readonly value: string;

  constructor(name: string) {
    if (!name.trim()) {
      throw new Error(VALIDATIONS.ITEM_NAME_REQUIRED);
    }
    this.value = name.trim();
  }

  getValue(): string {
    return this.value;
  }

  static create(name: string): Result<ItemName> {
    try {
      return Result.ok(new ItemName(name));
    } catch (error) {
      return Result.fail(error instanceof Error ? error.message : String(error));
    }
  }
}