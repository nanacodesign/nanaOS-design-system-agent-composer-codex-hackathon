import { CONTAINER_STYLE_DEFAULT, type ContainerStyle } from "./values";
export {
  CONTAINER_STYLE_DEFAULT,
  CONTAINER_STYLE_VALUES,
  CONTAINER_STYLE_TRANSPARENT_VALUES,
  CONTAINER_STYLE_TRANSPARENT_PROP,
  CONTAINER_STYLE_TRANSPARENT_CAPABILITY,
  CONTAINER_STYLE_PLAIN_VALUES,
  CONTAINER_STYLE_PLAIN_PROP,
  CONTAINER_STYLE_PLAIN_CAPABILITY,
  CONTAINER_STYLE_FILLED_VALUES,
  CONTAINER_STYLE_FILLED_PROP,
  CONTAINER_STYLE_FILLED_CAPABILITY,
  type ContainerStyle,
} from "./values";

// `allowed` is the owner's own set (CONTAINER_STYLE_TRANSPARENT_VALUES,
// CONTAINER_STYLE_PLAIN_VALUES or CONTAINER_STYLE_FILLED_VALUES). A value
// outside it falls back, so an owner never renders a treatment its API does
// not list.
export function resolveContainerStyle(allowed: readonly ContainerStyle[], value?: string, fallback?: string): ContainerStyle {
  return [value, fallback].find((candidate) =>
    allowed.includes(candidate as ContainerStyle),
  ) as ContainerStyle | undefined ?? CONTAINER_STYLE_DEFAULT;
}

// transparent paints nothing, so it carries no Surface marker; outlined,
// elevated, plain, filled and filled-hairline are painted and join the
// Surface rule.
export function containerStyleAttributes(allowed: readonly ContainerStyle[], value?: string, fallback?: string) {
  const surface = resolveContainerStyle(allowed, value, fallback);
  return {
    "data-container-surface": surface,
    ...(surface === "transparent" ? {} : { "data-surface": "" }),
  };
}
