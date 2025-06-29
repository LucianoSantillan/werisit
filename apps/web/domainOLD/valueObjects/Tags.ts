import { uuid } from "@/apps/web/utils/uuid";
import { Result } from "@/shared/Result";


import { Tag } from "./Tag";

export class Tags {
    private readonly _tags: Tag[];

    private constructor(tags: Tag[]) {
        this._tags = tags;
    }

    static create(tags: Tag[]): Result<Tags> {
        const uniqueValues = new Set(tags.map(t => t.getValue()));
        if (uniqueValues.size !== tags.length) {
            return Result.fail("Duplicate tags are not allowed.");
        }

        return Result.ok(new Tags(tags));
    }

    static createEmpty(): Tags {
        return new Tags([]);
    }

    static createFromStrings(tagStrings: string[]): Result<Tags> {
        const tags: Tag[] = [];

        for (const tagString of tagStrings) {
            const tagResult = Tag.create(uuid(), tagString);
            if (tagResult.error) {
                return Result.fail(`Failed to create tag: ${tagString}`);
            }
            tags.push(tagResult.value);
        }

        return Tags.create(tags);
    }

    get value(): string[] {
        return this._tags.map(t => t.getValue());
    }

    get tags(): Tag[] {
        return this._tags;
    }

    has(tag: Tag): boolean {
        return this._tags.some(t => t.equals(tag));
    }

    add(tag: Tag): Result<Tags> {
        if (this.has(tag)) {
            return Result.fail("Tag already exists.");
        }
        return Tags.create([...this._tags, tag]);
    }

    remove(tag: Tag): Result<Tags> {
        const updated = this._tags.filter(t => !t.equals(tag));
        return Tags.create(updated);
    }
}
