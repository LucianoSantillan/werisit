import { Item } from '@/entities/item';
import { Space } from '@/entities/space';

export type RowContent = Space | Item;

export interface Row {
    id: number;
    content: RowContent;
    type: 'space' | 'item';
}

// Type guards
export function isSpace(content: RowContent): content is Space {
    return 'parentSpaceId' in content;
}

export function isItem(content: RowContent): content is Item {
    return 'spaceId' in content;
}

export function isTopLevelSpace(space: Space): boolean {
    return !space.parentSpaceId;
}

export function isFreeItem(item: Item): boolean {
    return !item.spaceId;
}