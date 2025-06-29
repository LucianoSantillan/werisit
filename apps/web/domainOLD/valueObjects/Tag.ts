import { Result } from "@/shared/Result";

export class Tag {
  private readonly id: number;
  private readonly value: string;

  private constructor(id: number, tag: string) {
    this.id = id;
    this.value = tag.trim();
  }

  getId(): number {
    return this.id;
  }

  getValue(): string {
    // throw new Error("Use 'value' property instead of 'getValue' method.");
    return this.value;
  }

  static create(id: number, tag: string): Result<Tag> {
    try {
      const tagNew = tag.toLowerCase();
      if (!tagNew.trim()) {
        return Result.fail("TAG_REQUIRED");
      }
      if (!id || id <= 0) {
        return Result.fail("INVALID_TAG_ID");
      }
      return Result.ok(new Tag(id, tagNew));
    } catch (error) {
      return Result.fail(error instanceof Error ? error.message : String(error));
    }
  }

  equals(other: Tag): boolean {
    return this.value === other.value;
  }
}