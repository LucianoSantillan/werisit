# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

People (alone or in a shared household) who keep a personal inventory of their belongings. Usage has two phases: an initial cataloging burst (adding many items and spaces in a row), then a long steady state where the most frequent job is finding where something is.

## Product Purpose

Werisit (`com.werisit.app`) is an offline-first personal inventory app. Items live inside hierarchical spaces (e.g. Building > Room > Container) with images, tags, quantity and optional expiration dates. Success: the user finds any item quickly, and cataloging a new one is low friction.

## Positioning

Spatial, hierarchical organization plus AI semantic search (language-aware, accent-insensitive, word-order-independent), working offline-first.

## Operating Context

Phone, one-handed, often standing in front of a shelf or drawer. Spanish and English UI. Data persists locally (Legend State + AsyncStorage) and syncs through Firebase for households. Free tier plus subscription/action balance for AI features.

## Capabilities and Constraints

- Home (`src/pages/spaces-items-list`) combines: balance indicator, user sidebar, breadcrumb navigation, text + AI search, filters/ordering/scope, list of spaces and items, single add menu (item or space), selection mode with bulk move/delete.
- Item: name, description, images (max 10), tags (max 20), quantity, deletableDate. Space: name, image, parent.
- All user-facing copy goes through i18n (en/es); Spanish is neutral, no voseo.
- Product name is "Werisit".
- Open decision: iOS is not shipped; platform recorded as android because builds are Android-only.

## Brand Commitments

Existing palette is derived from the app icon (navy, cream, mustard, sage, dusty blue); see `.claude/DESIGN.md`. Whether the redesign keeps or replaces it is decided in the visual-world step, not here.

## Product Principles

1. Finding beats browsing: search is the most frequent job after the first weeks.
2. Cataloging must stay one tap away, since it dominates early use.
3. Spatial hierarchy is the product's mental model; the user should always know where they are in it.
4. Works offline and one-handed.

## Accessibility & Inclusion

No specific standard established. Default to sensible Android touch target sizes and contrast.
