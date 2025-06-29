import { Tag as TagDomain } from "@/domainOLD/valueObjects/Tag";

export class Tag {
  private readonly value: string;

  constructor(tag: string) {
    if (!tag.trim()) {
      throw new Error("TAG_REQUIRED");
    }
    this.value = tag.trim();
  }

  getValue(): string {
    return this.value;
  }

  static fromDomain(tag: TagDomain): Tag {
    return new Tag(tag.getValue());
  }
}