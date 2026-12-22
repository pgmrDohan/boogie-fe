import type {CSSProperties} from "react";

import {IconColorWheel} from "@/assets/icons";

import {
  BOOGIE_PALETTE,
  PALETTE_WHITE,
  hueOf,
  withHue,
} from "@/pages/ArticleCover/palette";
import styles from "./ColorPanel.module.scss";

const swatchStyle = (color: string) => ({"--swatch": color}) as CSSProperties;

type ColorPaletteProps = {
  value: string;
  recent: string | null;
  onPick: (color: string) => void;
  onOpenPicker: () => void;
};

// "최근 사용한 색" + "Boogie 팔레트" swatches.
export const ColorPalette = ({
  value,
  recent,
  onPick,
  onOpenPicker,
}: ColorPaletteProps) => (
  <div className={styles.palette}>
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>최근 사용한 색</h3>
      <div className={styles.row}>
        {recent ? (
          <button
            type="button"
            className={styles.swatch}
            style={swatchStyle(recent)}
            data-white={recent === PALETTE_WHITE || undefined}
            aria-label={`최근 사용한 색 ${recent}`}
            aria-pressed={value === recent}
            onClick={() => onPick(recent)}
          />
        ) : (
          <span className={`${styles.swatch} ${styles.emptySwatch}`} />
        )}
      </div>
    </section>
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>Boogie 팔레트</h3>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.wheel}
          aria-label="색상 직접 선택"
          onClick={onOpenPicker}
        >
          <IconColorWheel />
        </button>
        {BOOGIE_PALETTE.map((color) => (
          <button
            key={color}
            type="button"
            className={styles.swatch}
            style={swatchStyle(color)}
            data-white={color === PALETTE_WHITE || undefined}
            aria-label={color}
            aria-pressed={value === color}
            onClick={() => onPick(color)}
          />
        ))}
      </div>
    </section>
  </div>
);

type HuePickerProps = {value: string; onChange: (color: string) => void};

// Replaces reanimated-color-picker: a hue slider with a CSS gradient track.
export const HuePicker = ({value, onChange}: HuePickerProps) => (
  <div className={styles.picker}>
    <div className={styles.preview} style={swatchStyle(value)} />
    <input
      type="range"
      className={styles.hue}
      min={0}
      max={359}
      value={hueOf(value)}
      aria-label="색상"
      onChange={(event) => onChange(withHue(value, Number(event.target.value)))}
    />
  </div>
);
