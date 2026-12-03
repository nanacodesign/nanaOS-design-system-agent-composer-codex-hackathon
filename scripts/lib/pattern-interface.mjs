import { resolveContentBlockGuide } from "./content-block-metadata.mjs";

// Pattern recipes expose a Web Component without duplicating the pattern's
// configuration contract or moving collection ownership into Components.
export function derivePatternInterfaceRecipe(recipe, guide) {
  guide = resolveContentBlockGuide(guide);
  const omitted = new Set(recipe.omitProps ?? []);
  const declared = new Map((guide.props ?? []).filter(prop => !omitted.has(prop.name)).map(prop => [prop.name, prop]));
  for (const prop of recipe.props ?? []) declared.set(prop.name, { ...declared.get(prop.name), ...prop });
  const props = [...declared.values()].map(prop => {
    if (!/^[a-zA-Z_$][\w$]*$/.test(prop.name)) {
      throw new Error(`${recipe.guideSource}: ${prop.name} is not a property name; omit nested guide entries from ${recipe.tag}.`);
    }
    return {
      name: prop.name,
      attribute: (prop.attribute ?? prop.name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)).replace(/^data-/, ""),
      type: prop.type,
      ...(prop.binding ? { binding: prop.binding } : {}),
      ...(prop.default !== undefined ? { default: prop.default } : {}),
      description: prop.description,
    };
  });
  return {
    ...recipe,
    props,
    defaults: Object.fromEntries(props.filter(prop => prop.default !== undefined).map(prop => [prop.name, prop.default])),
    variants: Object.fromEntries(props.filter(prop => Array.isArray(prop.type)).map(prop => [prop.name, prop.type])),
  };
}
