// Cover colors are data: they are saved to the article as `cover.color`
// strings (and RN saved these exact hex values), so they live here instead of
// being design tokens.
export const COVER_COLOR_DEFAULT = "#425E7C";
export const PALETTE_WHITE = "#FFFFFF";
// Preview-only title color default (RN COLORS.BLACK); not saved.
export const TITLE_COLOR_DEFAULT = "#000000";

export const BOOGIE_PALETTE = [
  PALETTE_WHITE,
  "#8F9499",
  "#080809",
  "#E5A9A9",
  "#FFF6BC",
  "#BEE5A9",
  "#A9E5DA",
  "#A9CAE5",
  "#C3A9E5",
  "#E5A9D6",
];

// Font choices, saved as `cover["text-family"]` (RN font names).
export const COVER_FONTS = [
  {value: "Pretendard", label: "기본 서체"},
  {value: "YESMyoungjo-Regular", label: "명조"},
  {value: "GangwonEduAllBold", label: "손글씨"},
] as const;

type Hsl = {h: number; s: number; l: number};

export const hexToHsl = (hex: string): Hsl | null => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const value = parseInt(match[1], 16);
  const r = ((value >> 16) & 255) / 255;
  const g = ((value >> 8) & 255) / 255;
  const b = (value & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return {h: 0, s: 0, l};
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return {h: (h * 60 + 360) % 360, s, l};
};

export const hslToHex = ({h, s, l}: Hsl) => {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  const toHex = (channel: number) =>
    Math.round((channel + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

// The hue slider keeps the saturation/lightness of the current color; for
// greys (no hue to rotate) it starts from the slider track's own color.
const TRACK_SATURATION = 1;
const TRACK_LIGHTNESS = 0.58;

export const withHue = (color: string, hue: number) => {
  const current = hexToHsl(color);
  const chromatic =
    current && current.s > 0.05 && current.l > 0.05 && current.l < 0.95;
  return hslToHex(
    chromatic
      ? {...current, h: hue}
      : {h: hue, s: TRACK_SATURATION, l: TRACK_LIGHTNESS},
  );
};

export const hueOf = (color: string) => Math.round(hexToHsl(color)?.h ?? 0);
