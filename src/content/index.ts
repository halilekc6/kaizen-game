/* Auto-loads every content module in this folder (new regions, enemies, quests, ...). Files load in
   alphabetical order after the base data in src/data/, so they can extend or override it. */
import.meta.glob(['./*.ts', '!./index.ts'], { eager: true });
