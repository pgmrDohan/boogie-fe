import {useEffect, useState} from "react";

import {pickImageFile} from "@/utils";

type CroppedCover = {blob: Blob; url: string};

// Pick → crop (square) → preview flow for a new cover image. Render
// `<ImageCropper file={cover.file} onCancel={cover.cancelCrop} onComplete={…}>`
// and call `cover.setCropped(blob)` from onComplete.
export const useCoverImage = () => {
  const [file, setFile] = useState<File | null>(null);
  const [cropped, setCroppedState] = useState<CroppedCover | null>(null);

  // Free the preview URL when it is replaced, cleared, or the page closes.
  useEffect(() => {
    if (!cropped) return;
    return () => URL.revokeObjectURL(cropped.url);
  }, [cropped]);

  const pick = async () => {
    const picked = await pickImageFile();
    if (picked) setFile(picked);
  };

  const setCropped = (blob: Blob) => {
    setFile(null);
    setCroppedState({blob, url: URL.createObjectURL(blob)});
  };

  return {
    file,
    // The cropped image to upload, and its preview URL.
    blob: cropped?.blob,
    previewUrl: cropped?.url,
    pick,
    cancelCrop: () => setFile(null),
    setCropped,
    clear: () => setCroppedState(null),
  };
};
