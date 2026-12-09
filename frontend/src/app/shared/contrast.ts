const WHITE = '#ffffff';
const BLACK = '#000000';

/** The relative luminance of an sRGB color (WCAG 2.1), or undefined if it is not #rgb or #rrggbb. */
function luminance(color: string): number | undefined {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color)?.[1];
  if (hex === undefined) return undefined;
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
  const linear = (start: number) => {
    const channel = parseInt(full.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(2) + 0.0722 * linear(4);
}

/**
 * White or black, whichever reads better on the background: the colors come from the content, and
 * white text on a light one falls below WCAG's contrast minimum. White when the color is unknown.
 */
export function textColorOn(background: string | null): string {
  const light = background === null ? undefined : luminance(background);
  if (light === undefined) return WHITE;
  const onWhite = 1.05 / (light + 0.05);
  const onBlack = (light + 0.05) / 0.05;
  return onBlack > onWhite ? BLACK : WHITE;
}
