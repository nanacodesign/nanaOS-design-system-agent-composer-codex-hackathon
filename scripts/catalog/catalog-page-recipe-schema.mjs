export const CATALOG_PAGE_KINDS = ["component", "pattern", "template", "foundation", "rule", "about"];

export const CATALOG_PREVIEW_CHROME = [
  "playground",
  "preview-table",
  "recipe-preview-examples",
  "doc-preview",
];

// The hero title's Display size. 56 is the default; a title too long for one
// line at 56 in the hero's 720 lane steps down to 48.
export const HERO_TITLE_SIZES = ["56", "48"];

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function fieldLabel(file, field) {
  return `${file}: ${field}`;
}

function validateStringArray(errors, file, field, value, { allowEmpty = false } = {}) {
  if (!Array.isArray(value)) {
    errors.push(`${fieldLabel(file, field)} must be an array.`);
    return;
  }
  if (!allowEmpty && value.length === 0) {
    errors.push(`${fieldLabel(file, field)} must not be empty.`);
  }
  value.forEach((item, index) => {
    if (!isNonEmptyString(item)) {
      errors.push(`${fieldLabel(file, `${field}[${index}]`)} must be a non-empty string.`);
    }
  });
}

function validatePreview(errors, file, preview) {
  if (preview === null) return;
  if (!isPlainObject(preview)) {
    errors.push(`${fieldLabel(file, "preview")} must be null or an object.`);
    return;
  }
  if (!isNonEmptyString(preview.section)) {
    errors.push(`${fieldLabel(file, "preview.section")} must name the preview section id.`);
  }
  if (!CATALOG_PREVIEW_CHROME.includes(preview.chrome)) {
    errors.push(`${fieldLabel(file, "preview.chrome")} must be one of ${CATALOG_PREVIEW_CHROME.join(", ")}.`);
  }
  if (preview.source !== undefined) {
    validateStringArray(errors, file, "preview.source", preview.source, { allowEmpty: true });
  }
  if (preview.showIntent !== undefined && typeof preview.showIntent !== "boolean") {
    errors.push(`${fieldLabel(file, "preview.showIntent")} must be a boolean when present.`);
  }
  if (preview.showHeading !== undefined && typeof preview.showHeading !== "boolean") {
    errors.push(`${fieldLabel(file, "preview.showHeading")} must be a boolean when present.`);
  }
  if (preview.showHeading === false && preview.launchOnly !== true) {
    errors.push(`${fieldLabel(file, "preview.showHeading")} can be false only with preview.launchOnly.`);
  }
  if (preview.launchOnly !== undefined && typeof preview.launchOnly !== "boolean") {
    errors.push(`${fieldLabel(file, "preview.launchOnly")} must be a boolean when present.`);
  }
  if (preview.launchOnly === true && !isNonEmptyString(preview.livePreview?.adapter)) {
    errors.push(`${fieldLabel(file, "preview.launchOnly")} requires a live-preview adapter.`);
  }
  if (preview.groupedProps !== undefined && typeof preview.groupedProps !== "boolean") {
    errors.push(`${fieldLabel(file, "preview.groupedProps")} must be a boolean when present.`);
  }
  if (preview.livePreview !== undefined) {
    if (!isPlainObject(preview.livePreview)) {
      errors.push(`${fieldLabel(file, "preview.livePreview")} must be an object when present.`);
    } else if (!isNonEmptyString(preview.livePreview.adapter)) {
      errors.push(`${fieldLabel(file, "preview.livePreview.adapter")} must be a non-empty string.`);
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(preview.livePreview.adapter)) {
      errors.push(`${fieldLabel(file, "preview.livePreview.adapter")} must use a lowercase kebab-case adapter id.`);
    }
  }
  if (preview.controls !== undefined) {
    if (!Array.isArray(preview.controls)) {
      errors.push(`${fieldLabel(file, "preview.controls")} must be an array when present.`);
    } else {
      preview.controls.forEach((control, controlIndex) => {
        const controlField = `preview.controls[${controlIndex}]`;
        if (!isPlainObject(control)) {
          errors.push(`${fieldLabel(file, controlField)} must be an object.`);
          return;
        }
        if (!isNonEmptyString(control.name)) {
          errors.push(`${fieldLabel(file, `${controlField}.name`)} must be a non-empty string.`);
        }
        if (!isNonEmptyString(control.label)) {
          errors.push(`${fieldLabel(file, `${controlField}.label`)} must be a non-empty string.`);
        }
        if (!["radio", "checkbox", "boolean", "number", "text"].includes(control.type)) {
          errors.push(`${fieldLabel(file, `${controlField}.type`)} must be radio, checkbox, boolean, number, or text.`);
        }
        if (control.group !== undefined && !isNonEmptyString(control.group)) {
          errors.push(`${fieldLabel(file, `${controlField}.group`)} must be a non-empty string when present.`);
        }
        if (control.internal !== undefined && typeof control.internal !== "boolean") {
          errors.push(`${fieldLabel(file, `${controlField}.internal`)} must be a boolean when present.`);
        }
        if (control.widget !== undefined && control.widget !== "binary-selector") {
          errors.push(`${fieldLabel(file, `${controlField}.widget`)} must be binary-selector; boolean controls always use a switch.`);
        }
        if (control.widget === "binary-selector" && (control.type !== "radio" || control.options?.length !== 2)) {
          errors.push(`${fieldLabel(file, controlField)} binary-selector requires exactly two radio options.`);
        }
        if (control.switchLabel !== undefined && !isNonEmptyString(control.switchLabel)) {
          errors.push(`${fieldLabel(file, `${controlField}.switchLabel`)} must be a non-empty string when present.`);
        }
        // `default` is the value a control starts at; `defaultValue` names the
        // canonical default an exclusive choice marks when they differ.
        if (control.defaultValue !== undefined && control.type !== "radio") {
          errors.push(`${fieldLabel(file, `${controlField}.defaultValue`)} is only for radio controls; booleans, multi-selects, and entry fields mark no default.`);
        }
        if (control.showNotes !== undefined && typeof control.showNotes !== "boolean") {
          errors.push(`${fieldLabel(file, `${controlField}.showNotes`)} must be a boolean when present.`);
        }
        if (control.type === "boolean") {
          if (typeof control.default !== "boolean") {
            errors.push(`${fieldLabel(file, `${controlField}.default`)} must be a boolean.`);
          }
          return;
        }
        if (control.type === "text") {
          if (typeof control.default !== "string") {
            errors.push(`${fieldLabel(file, `${controlField}.default`)} must be a string.`);
          }
          return;
        }
        if (control.type === "number") {
          if (typeof control.default !== "number" || !Number.isFinite(control.default)) {
            errors.push(`${fieldLabel(file, `${controlField}.default`)} must be a finite number.`);
          }
          for (const bound of ["min", "max", "step"]) {
            if (control[bound] !== undefined && (typeof control[bound] !== "number" || !Number.isFinite(control[bound]))) {
              errors.push(`${fieldLabel(file, `${controlField}.${bound}`)} must be a finite number when present.`);
            }
          }
          if (control.min !== undefined && control.max !== undefined && control.min > control.max) {
            errors.push(`${fieldLabel(file, `${controlField}.min`)} must not be greater than max.`);
          }
          if (control.step !== undefined && control.step <= 0) {
            errors.push(`${fieldLabel(file, `${controlField}.step`)} must be greater than zero.`);
          }
          return;
        }
        if (!Array.isArray(control.options) || control.options.length === 0) {
          errors.push(`${fieldLabel(file, `${controlField}.options`)} must be a non-empty array.`);
          return;
        }
        const optionValues = [];
        const optionGroups = new Set();
        control.options.forEach((option, optionIndex) => {
          const optionField = `${controlField}.options[${optionIndex}]`;
          if (!isPlainObject(option)) {
            errors.push(`${fieldLabel(file, optionField)} must be an object.`);
            return;
          }
          if (!isNonEmptyString(option.value)) {
            errors.push(`${fieldLabel(file, `${optionField}.value`)} must be a non-empty string.`);
          } else {
            optionValues.push(option.value);
          }
          if (!isNonEmptyString(option.label)) {
            errors.push(`${fieldLabel(file, `${optionField}.label`)} must be a non-empty string.`);
          }
          if (option.group !== undefined && !isNonEmptyString(option.group)) {
            errors.push(`${fieldLabel(file, `${optionField}.group`)} must be a non-empty string when present.`);
          } else if (isNonEmptyString(option.group)) {
            optionGroups.add(option.group);
          }
        });
        if (control.groupNotes !== undefined) {
          if (!isPlainObject(control.groupNotes)) {
            errors.push(`${fieldLabel(file, `${controlField}.groupNotes`)} must be an object when present.`);
          } else {
            Object.entries(control.groupNotes).forEach(([group, note]) => {
              if (!isNonEmptyString(group)) {
                errors.push(`${fieldLabel(file, `${controlField}.groupNotes`)} keys must be non-empty strings.`);
              } else if (!optionGroups.has(group)) {
                errors.push(`${fieldLabel(file, `${controlField}.groupNotes.${group}`)} must name an existing option group.`);
              }
              if (!isNonEmptyString(note)) {
                errors.push(`${fieldLabel(file, `${controlField}.groupNotes.${group}`)} must be a non-empty string.`);
              }
            });
          }
        }
        if (control.type === "checkbox") {
          const selectedValues = Array.isArray(control.default)
            ? control.default
            : String(control.default ?? "").split(",").filter(Boolean);
          if (!Array.isArray(control.default) && !isNonEmptyString(control.default)) {
            errors.push(`${fieldLabel(file, `${controlField}.default`)} must be a non-empty option value array or comma-separated string.`);
          }
          selectedValues.forEach((value, valueIndex) => {
            if (!isNonEmptyString(value) || !optionValues.includes(value)) {
              errors.push(`${fieldLabel(file, `${controlField}.default[${valueIndex}]`)} must match an option value.`);
            }
          });
        } else {
          if (!isNonEmptyString(control.default) || !optionValues.includes(control.default)) {
            errors.push(`${fieldLabel(file, `${controlField}.default`)} must match an option value.`);
          }
          if (control.defaultValue !== undefined && control.defaultValue !== null
            && !optionValues.includes(control.defaultValue)) {
            errors.push(`${fieldLabel(file, `${controlField}.defaultValue`)} must match an option value, or be null when no offered option is the canonical default.`);
          }
        }
      });
    }
  }
  if (preview.outputs !== undefined) {
    if (!Array.isArray(preview.outputs)) {
      errors.push(`${fieldLabel(file, "preview.outputs")} must be an array when present.`);
    } else {
      preview.outputs.forEach((output, outputIndex) => {
        const outputField = `preview.outputs[${outputIndex}]`;
        if (!isPlainObject(output)) {
          errors.push(`${fieldLabel(file, outputField)} must be an object.`);
          return;
        }
        for (const field of ["name", "label", "default"]) {
          if (!isNonEmptyString(output[field])) {
            errors.push(`${fieldLabel(file, `${outputField}.${field}`)} must be a non-empty string.`);
          }
        }
      });
    }
  }
}

function validatePageChrome(errors, file, recipe) {
  if (recipe.hero !== undefined && typeof recipe.hero !== "boolean") {
    errors.push(`${fieldLabel(file, "hero")} must be a boolean when present.`);
  }
  if (recipe.heroTitleSize !== undefined && !HERO_TITLE_SIZES.includes(recipe.heroTitleSize)) {
    errors.push(`${fieldLabel(file, "heroTitleSize")} must be one of ${HERO_TITLE_SIZES.join(", ")} when present.`);
  }
  if (recipe.articleClass !== undefined && !isNonEmptyString(recipe.articleClass)) {
    errors.push(`${fieldLabel(file, "articleClass")} must be a non-empty string when present.`);
  }
}

function validateSections(errors, file, sections) {
  if (!isPlainObject(sections)) {
    errors.push(`${fieldLabel(file, "sections")} must be an object.`);
    return;
  }
  const hasSource = isNonEmptyString(sections.source);
  const hasHtml = isNonEmptyString(sections.html);
  if (hasSource === hasHtml) {
    errors.push(`${fieldLabel(file, "sections")} must define exactly one of sections.source or sections.html.`);
  }
  if (sections.head !== undefined && !isNonEmptyString(sections.head)) {
    errors.push(`${fieldLabel(file, "sections.head")} must be a non-empty string when present.`);
  }
  if (sections.examples !== undefined && sections.examples !== false && !isNonEmptyString(sections.examples)) {
    errors.push(`${fieldLabel(file, "sections.examples")} must be a non-empty source path, or false to omit the Preview, when present.`);
  }
  if (sections.apiReference !== undefined && typeof sections.apiReference !== "boolean") {
    errors.push(`${fieldLabel(file, "sections.apiReference")} must be a boolean when present.`);
  }
}

function validateToc(errors, file, toc) {
  if (toc === "auto") return;
  if (!Array.isArray(toc)) {
    errors.push(`${fieldLabel(file, "toc")} must be "auto" or an array.`);
    return;
  }
  toc.forEach((item, index) => {
    if (!isPlainObject(item)) {
      errors.push(`${fieldLabel(file, `toc[${index}]`)} must be an object.`);
      return;
    }
    if (!isNonEmptyString(item.id)) {
      errors.push(`${fieldLabel(file, `toc[${index}].id`)} must be a non-empty string.`);
    }
    if (!isNonEmptyString(item.label)) {
      errors.push(`${fieldLabel(file, `toc[${index}].label`)} must be a non-empty string.`);
    }
    if (item.enabled !== undefined && typeof item.enabled !== "boolean") {
      errors.push(`${fieldLabel(file, `toc[${index}].enabled`)} must be a boolean when present.`);
    }
  });
}

function validateRelationships(errors, file, relationships) {
  if (relationships === undefined) return;
  if (!Array.isArray(relationships)) {
    errors.push(`${fieldLabel(file, "relationships")} must be an array when present.`);
    return;
  }

  relationships.forEach((group, groupIndex) => {
    const groupField = `relationships[${groupIndex}]`;
    if (!isPlainObject(group)) {
      errors.push(`${fieldLabel(file, groupField)} must be an object.`);
      return;
    }
    if (!isNonEmptyString(group.label)) {
      errors.push(`${fieldLabel(file, `${groupField}.label`)} must be a non-empty string.`);
    }
    if (!Array.isArray(group.items)) {
      errors.push(`${fieldLabel(file, `${groupField}.items`)} must be an array.`);
      return;
    }

    group.items.forEach((item, itemIndex) => {
      const itemField = `${groupField}.items[${itemIndex}]`;
      if (isNonEmptyString(item)) return;
      if (!isPlainObject(item)) {
        errors.push(`${fieldLabel(file, itemField)} must be a non-empty string or an object.`);
        return;
      }
      if (!isNonEmptyString(item.label)) {
        errors.push(`${fieldLabel(file, `${itemField}.label`)} must be a non-empty string.`);
      }
      if (item.href !== undefined && !isNonEmptyString(item.href)) {
        errors.push(`${fieldLabel(file, `${itemField}.href`)} must be a non-empty string when present.`);
      }
    });
  });
}

export function validateCatalogPageRecipe(recipe, file = "Catalog Page Recipe") {
  const errors = [];

  if (!isPlainObject(recipe)) {
    return [`${file}: recipe must be an object.`];
  }

  if (!CATALOG_PAGE_KINDS.includes(recipe.kind)) {
    errors.push(`${fieldLabel(file, "kind")} must be one of ${CATALOG_PAGE_KINDS.join(", ")}.`);
  }
  for (const field of ["title", "description"]) {
    if (!isNonEmptyString(recipe[field])) {
      errors.push(`${fieldLabel(file, field)} must be a non-empty string.`);
    }
  }
  validateStringArray(errors, file, "source", recipe.source);
  validatePreview(errors, file, recipe.preview);
  if (recipe.preview?.groupedProps === true && Array.isArray(recipe.preview.controls)) {
    const groups = [];
    for (const control of recipe.preview.controls) {
      if (!isNonEmptyString(control?.group)) {
        errors.push(`${fieldLabel(file, "preview.controls")} must name a group for every control when groupedProps is true.`);
        continue;
      }
      const group = control.group.trim();
      if (groups.at(-1) === group) continue;
      if (groups.includes(group)) errors.push(`${fieldLabel(file, "preview.controls")} must keep each Props group consecutive.`);
      groups.push(group);
    }
    if (groups[0] !== `${recipe.title} Props`) {
      errors.push(`${fieldLabel(file, "preview.controls")} must start with the subject's "${recipe.title} Props" group.`);
    }
  }
  validatePageChrome(errors, file, recipe);
  validateSections(errors, file, recipe.sections);
  validateToc(errors, file, recipe.toc);
  validateRelationships(errors, file, recipe.relationships);

  return errors;
}

export function assertCatalogPageRecipe(recipe, file = "Catalog Page Recipe") {
  const errors = validateCatalogPageRecipe(recipe, file);
  if (errors.length > 0) {
    throw new Error(`Invalid Catalog Page Recipe:\n${errors.map((error) => `  - ${error}`).join("\n")}`);
  }
}
