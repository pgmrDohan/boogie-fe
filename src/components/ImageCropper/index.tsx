import {useEffect, useState} from "react";
import Cropper from "react-easy-crop";

import {type CropArea, cropToBlob} from "@/utils";

import styles from "./index.module.scss";

type ImageCropperProps = {
  // The picked image. The cropper is shown while this is set.
  file: File | null;
  aspect?: number;
  round?: boolean;
  onCancel: () => void;
  onComplete: (blob: Blob) => void;
};

// Full-screen crop step after picking an image (profile photo, covers).
export const ImageCropper = ({
  file,
  aspect = 1,
  round = false,
  onCancel,
  onComplete,
}: ImageCropperProps) => {
  const [src, setSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({x: 0, y: 0});
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<CropArea | null>(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    setCrop({x: 0, y: 0});
    setZoom(1);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!file || !src) return null;

  const complete = async () => {
    if (area) onComplete(await cropToBlob(src, area));
  };

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal
      aria-label="이미지 자르기"
    >
      <div className={styles.toolbar}>
        <button type="button" onClick={onCancel}>
          취소
        </button>
        <button
          type="button"
          className={styles.done}
          onClick={complete}
          disabled={!area}
        >
          완료
        </button>
      </div>
      <div className={styles.stage}>
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          cropShape={round ? "round" : "rect"}
          showGrid={false}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, pixels) => setArea(pixels)}
        />
      </div>
    </div>
  );
};
