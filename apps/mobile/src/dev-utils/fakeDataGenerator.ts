/**
 * Fake Data Generator for Development Testing
 * Generates comprehensive test data matching product requirements
 */

import * as Crypto from 'expo-crypto';
import { Item, Space } from '@fordevreason/shared';
import type { StoredItem } from '../features/items/itemsStore';
import type { StoredSpace } from '../features/spaces/spacesStore';
import type { ImageRef } from '../shared/lib/firebase-image-storage';

// Realistic item names with Spanish and English mix
const ITEM_NAMES = {
  tools: [
    'Taladro Eléctrico',
    'José\'s Hammer',
    'Paño de limpieza',
    'Electric Hand Drill with Battery Pack',
    'Destornillador',
    'Wire Cutters',
  ],
  kitchen: [
    'Coffee Maker',
    'Café Storage Container',
    'artículos de cocina',
    'Olla de presión',
    'Kitchen Knife Set',
    'Tazón de cerámica',
  ],
  clothing: [
    'Winter Jacket',
    'Camisa de José',
    'niño\'s Toys',
    'Blue Running Shoes',
    'Pantalón de mezclilla',
  ],
  electronics: [
    'Laptop Charger',
    'Cámara Digital',
    'Bluetooth Speaker',
    'Cable USB-C',
  ],
  documents: [
    'Tax Documents 2024',
    'Documentos Médicos',
    'Birth Certificates',
    'Recibos Importantes',
  ],
  sports: [
    'Soccer Ball',
    'Balón de baloncesto',
    'Yoga Mat',
    'Tennis Racket',
  ],
};

// Space names with 3-level hierarchy
const SPACE_HIERARCHY = {
  buildings: [
    { name: 'Main Building', rooms: ['Dormitorio Principal', 'Kitchen', 'Living Room'] },
    { name: 'Garaje', rooms: ['Workshop', 'Storage Area'] },
    { name: 'Storage Unit', rooms: ['Baño Principal', 'Café Storage'] },
  ],
  containers: [
    'Closet',
    'Top Shelf Box',
    'Tool Cabinet',
    'Blue Bin',
    'Caja de Navidad',
    'Under Bed Storage',
    'Red Toolbox',
    'Kitchen Drawer',
  ],
};

// Tag names with Spanish accent characters
const TAG_NAMES = [
  'Tools',
  'Kitchen',
  'José\'s Things',
  'artículos de cocina',
  'Seasonal',
  'Electronics',
  'Temporada de Navidad',
  'Important Documents',
];

// Item descriptions (optional)
const DESCRIPTIONS = [
  'Heavy duty cutting tool',
  'Para uso diario',
  'Professional grade equipment',
  'Artículo de temporada',
  'Needs battery replacement soon',
  'En buen estado',
];

/**
 * Generate fake spaces with 3-level hierarchy
 * Returns array of created spaces
 */
export async function generateFakeSpaces(): Promise<StoredSpace[]> {
  const createdSpaces: StoredSpace[] = [];

  for (const building of SPACE_HIERARCHY.buildings) {
    // Create building (Level 1)
    const buildingSpace = await Space.create({
      name: building.name,
    });
    const buildingStored: StoredSpace = {
      id: buildingSpace.id,
      visibleId: (createdSpaces.length + 1).toString(),
      name: buildingSpace.name,
      createdAt: new Date().toISOString(),
    };
    createdSpaces.push(buildingStored);

    // Create rooms for this building (Level 2)
    for (const roomName of building.rooms) {
      const roomSpace = await Space.create({
        name: roomName,
        parentSpaceId: buildingSpace.id,
      });
      const roomStored: StoredSpace = {
        id: roomSpace.id,
        visibleId: (createdSpaces.length + 1).toString(),
        name: roomSpace.name,
        parentSpaceId: buildingSpace.id,
        createdAt: new Date().toISOString(),
      };
      createdSpaces.push(roomStored);

      // Create 1-2 containers per room (Level 3)
      const containerCount = Math.random() > 0.5 ? 2 : 1;
      const availableContainers = [...SPACE_HIERARCHY.containers];

      for (let i = 0; i < containerCount && availableContainers.length > 0; i++) {
        const containerIndex = Math.floor(Math.random() * availableContainers.length);
        const containerName = availableContainers.splice(containerIndex, 1)[0];

        const containerSpace = await Space.create({
          name: containerName,
          parentSpaceId: roomSpace.id,
        });
        const containerStored: StoredSpace = {
          id: containerSpace.id,
          visibleId: (createdSpaces.length + 1).toString(),
          name: containerSpace.name,
          parentSpaceId: roomSpace.id,
          createdAt: new Date().toISOString(),
        };
        createdSpaces.push(containerStored);
      }
    }
  }

  return createdSpaces;
}

/**
 * Generate fake items with varied properties
 * Returns array of created items
 */
export async function generateFakeItems(spaces: StoredSpace[]): Promise<StoredItem[]> {
  const createdItems: StoredItem[] = [];
  const allItemNames: string[] = [];

  // Flatten all item names
  Object.values(ITEM_NAMES).forEach(category => {
    allItemNames.push(...category);
  });

  // Get container spaces (Level 3 - have parentSpaceId pointing to rooms)
  const containerSpaces = spaces.filter(space => {
    const parentSpace = spaces.find(s => s.id === space.parentSpaceId);
    return parentSpace && parentSpace.parentSpaceId !== undefined;
  });

  // Ensure at least one empty container
  const emptyContainerId = containerSpaces[0]?.id;

  // Generate 30-40 items
  const itemCount = 30 + Math.floor(Math.random() * 11); // 30-40

  for (let i = 0; i < itemCount && i < allItemNames.length; i++) {
    const name = allItemNames[i];

    // 50% have placeholder images from picsum.photos (free placeholder service)
    const hasImage = Math.random() > 0.5;
    const images = hasImage
      ? [`https://picsum.photos/seed/${i}/400/400`]
      : undefined;
    const imageRefs: ImageRef[] | undefined = images?.map((uri) => ({
      id: Crypto.randomUUID(),
      localUri: uri,
      downloadUrl: null,
    }));

    // Varied tag assignment: 0-4 tags
    const tagCount = Math.floor(Math.random() * 5); // 0-4
    const tags: string[] = [];
    const availableTags = [...TAG_NAMES];
    for (let t = 0; t < tagCount && availableTags.length > 0; t++) {
      const tagIndex = Math.floor(Math.random() * availableTags.length);
      tags.push(availableTags.splice(tagIndex, 1)[0]);
    }

    // 50% have descriptions
    const hasDescription = Math.random() > 0.5;
    const description = hasDescription
      ? DESCRIPTIONS[Math.floor(Math.random() * DESCRIPTIONS.length)]
      : undefined;

    // 10% have missing location (2-3 items out of 30-40)
    const hasMissingLocation = Math.random() < 0.1;
    let spaceId: string | undefined;

    if (!hasMissingLocation && containerSpaces.length > 0) {
      // Don't assign to the first container (keep it empty)
      const availableContainers = containerSpaces.filter(c => c.id !== emptyContainerId);
      if (availableContainers.length > 0) {
        spaceId = availableContainers[Math.floor(Math.random() * availableContainers.length)].id;
      }
    }

    // Varied quantities
    const quantity = Math.random() > 0.7 ? Math.floor(Math.random() * 5) + 2 : 1; // Mostly 1, some 2-6

    // 15% of items are retired
    const isRetired = Math.random() < 0.15;

    const item = await Item.create({
      name,
      description,
      images,
      tags: tags.length > 0 ? tags : undefined,
      quantity,
    });

    const storedItem: StoredItem = {
      id: item.id,
      name: item.name,
      description: item.description,
      images: imageRefs,
      tags: item.tags,
      quantity: item.quantity,
      spaceId,
      retired: isRetired || undefined,
      createdAt: new Date().toISOString(),
    };

    createdItems.push(storedItem);
  }

  return createdItems;
}

/**
 * Get all unique tags from generated items
 */
export function getAllTags(): string[] {
  return TAG_NAMES;
}
