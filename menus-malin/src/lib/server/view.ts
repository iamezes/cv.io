import "server-only";
import type { PickerIngredient } from "@/components/IngredientPicker";
import { compatibleUnits } from "@/lib/domain/units";
import type { CatalogIngredient } from "./services/catalog";

export function pickerIngredients(map: Map<string, CatalogIngredient>): PickerIngredient[] {
  return [...map.values()]
    .map((i) => ({
      id: i.id,
      name: i.name,
      synonyms: i.synonyms,
      units: compatibleUnits(i),
      baseUnit: i.baseUnit,
      aisle: i.aisle,
      pieceName: i.pieceName ?? null,
      shelfLifeDays: i.shelfLifeDays,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}
