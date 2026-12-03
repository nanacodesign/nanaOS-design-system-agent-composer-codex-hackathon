import { resolveTextCompositionSize } from "../../capabilities/text-composition-size.mjs";
import {
  createTextCompositionRecordFromAddress,
  normalizeTextComposition,
} from "../text-composition/text-composition.mjs";
import guide from "./subscribe.guide.json" with { type: "json" };
import baseline from "./subscribe-consent.composition.json" with { type: "json" };

/** Resolve owned geometry once while retaining the product's consent slot. */
export function resolveSubscribeComposition(size = "16") {
  const resolved = resolveTextCompositionSize(guide.sizeRelations.compositions.newsletterCopy, size);
  const composition = createTextCompositionRecordFromAddress(resolved.id);
  return normalizeTextComposition({
    ...baseline,
    id: composition.id,
    name: `Subscribe ${size}`,
    description: `Subscribe size ${size}: headline, description, and required consent resolved through the shared Size capability.`,
    gap: composition.gap,
    lines: composition.lines,
    slots: baseline.slots.map((slot, index) => ({
      ...slot,
      ...composition.slots[index],
      id: slot.id,
      contentKey: slot.contentKey,
      ...(slot.props ? { props: {
        ...slot.props,
        ...(Object.hasOwn(slot.props, "size") ? { size: composition.slots[index].size } : {}),
      } } : {}),
    })),
  });
}
