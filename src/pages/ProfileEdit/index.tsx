import {useQueryClient} from "@tanstack/react-query";
import {useEffect, useState} from "react";
import {Link, useNavigate} from "react-router";

import {isHttpError} from "@/api/client";
import {
  useUpdateUserMutation,
  useUploadUserImageMutation,
  userKeys,
  useUserInfoQuery,
} from "@/api/user";
import {
  IconProfileBasicImg,
  IconProfileCamera,
  IconProfileImage,
  IconProfileNo,
  IconProfileRight,
  IconProfileThema1,
  IconProfileThema2,
  IconProfileThema3,
  IconProfileThema4,
  IconProfileThema5,
  IconProfileThema6,
  IconProfileTrash,
} from "@/assets/icons";
import {BottomSheet, Header, ImageCropper, useDialog} from "@/components";
import {normalizeImageUrl, pickImageFile} from "@/utils";

import styles from "./index.module.scss";

// Index i is saved as theme i + 1 (the API expects 1-6).
const THEMES = [
  {Icon: IconProfileThema1, className: styles.thema1},
  {Icon: IconProfileThema2, className: styles.thema2},
  {Icon: IconProfileThema3, className: styles.thema3},
  {Icon: IconProfileThema4, className: styles.thema4},
  {Icon: IconProfileThema5, className: styles.thema5},
  {Icon: IconProfileThema6, className: styles.thema6},
];

type PickedImage = {file: File; url: string};

export default function ProfileEdit() {
  const navigate = useNavigate();
  const dialog = useDialog();
  const queryClient = useQueryClient();
  const {data: userInfo} = useUserInfoQuery();
  const updateUser = useUpdateUserMutation();
  const uploadImage = useUploadUserImageMutation();

  const [themaDraft, setThemaDraft] = useState<number | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [useDefaultImage, setUseDefaultImage] = useState(false);
  // The src that failed to load; a new src gets a fresh try.
  const [failedSrc, setFailedSrc] = useState<string>();

  // Revoke the preview URL when it is replaced or the page closes.
  useEffect(() => {
    if (!picked) return;
    return () => URL.revokeObjectURL(picked.url);
  }, [picked]);

  const savedTheme = userInfo?.theme;
  const savedThema =
    typeof savedTheme === "number" && savedTheme >= 1 && savedTheme <= 6
      ? savedTheme - 1
      : null;
  const selectedThema = themaDraft ?? savedThema;

  const imageSrc = picked?.url ?? normalizeImageUrl(userInfo?.profileImage);
  const showDefaultImage =
    useDefaultImage || !imageSrc || failedSrc === imageSrc;
  const isSaving = updateUser.isPending || uploadImage.isPending;

  const save = async () => {
    try {
      if (picked) await uploadImage.mutateAsync({file: picked.file});

      const nextTheme = selectedThema !== null ? selectedThema + 1 : undefined;
      if (nextTheme !== undefined && nextTheme !== savedTheme) {
        await updateUser.mutateAsync({theme: nextTheme});
      }

      await queryClient.invalidateQueries({queryKey: userKeys.info});
      navigate(-1);
    } catch (error) {
      const message = isHttpError(error) ? error.serverMessage : "";
      dialog.alert(message || "프로필 저장 중 문제가 발생했습니다.", "오류");
    }
  };

  const selectDefaultImage = () => {
    setPicked(null);
    setUseDefaultImage(true);
    setIsSheetOpen(false);
  };

  const selectAlbum = async () => {
    setIsSheetOpen(false);
    const file = await pickImageFile();
    if (file) setCropFile(file);
  };

  const deleteImage = () => {
    setPicked(null);
    setUseDefaultImage(false);
    setIsSheetOpen(false);
  };

  const completeCrop = (blob: Blob) => {
    const file = new File([blob], "profile.jpg", {type: blob.type});
    setPicked({file, url: URL.createObjectURL(file)});
    setUseDefaultImage(false);
    setCropFile(null);
  };

  return (
    <main className={styles.page}>
      <Header
        title="프로필 편집"
        right={
          <button
            type="button"
            className={styles.save}
            onClick={save}
            disabled={isSaving}
          >
            {isSaving ? "저장중" : "저장"}
          </button>
        }
      />

      <section className={styles.photo}>
        <button
          type="button"
          className={styles.avatarButton}
          aria-label="프로필 사진 수정"
          onClick={() => setIsSheetOpen(true)}
        >
          {showDefaultImage ? (
            <IconProfileNo className={styles.avatar} aria-hidden />
          ) : (
            <img
              className={styles.avatar}
              src={imageSrc}
              alt=""
              decoding="async"
              onError={() => setFailedSrc(imageSrc)}
            />
          )}
          <span className={styles.cameraBadge} aria-hidden>
            <IconProfileCamera />
          </span>
        </button>
        <button
          type="button"
          className={styles.editPhoto}
          onClick={() => setIsSheetOpen(true)}
        >
          프로필 사진 수정
        </button>
      </section>

      <div className={styles.form}>
        <Link to="/profile/pen-name" className={styles.section}>
          <span className={styles.row}>
            <span className={styles.label}>필명</span>
            <IconProfileRight className={styles.chevron} aria-hidden />
          </span>
          <span className={styles.value}>{userInfo?.username ?? ""}</span>
        </Link>

        <Link to="/profile/sentence" className={styles.section}>
          <span className={styles.row}>
            <span className={styles.label}>나의 문장</span>
            <IconProfileRight className={styles.chevron} aria-hidden />
          </span>
          <span className={styles.value}>{userInfo?.description ?? ""}</span>
        </Link>

        <section className={styles.themaSection}>
          <h2 className={styles.row}>
            <span className={styles.label}>나의 문장 테마</span>
            <IconProfileRight className={styles.chevron} aria-hidden />
          </h2>
          <ul className={styles.themaGrid}>
            {THEMES.map(({Icon, className}, index) => (
              <li key={className}>
                <button
                  type="button"
                  className={`${styles.thema} ${className}`}
                  aria-label={`테마 ${index + 1}`}
                  aria-pressed={selectedThema === index}
                  onClick={() => setThemaDraft(index)}
                >
                  <Icon className={styles.themaIcon} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <BottomSheet open={isSheetOpen} onClose={() => setIsSheetOpen(false)}>
        <ul className={styles.options}>
          <li>
            <button
              type="button"
              className={styles.option}
              onClick={selectDefaultImage}
            >
              <IconProfileBasicImg aria-hidden />
              기본이미지
            </button>
          </li>
          <li>
            <button
              type="button"
              className={styles.option}
              onClick={selectAlbum}
            >
              <IconProfileImage aria-hidden />
              앨범
            </button>
          </li>
          <li>
            <button
              type="button"
              className={`${styles.option} ${styles.delete}`}
              onClick={deleteImage}
            >
              <IconProfileTrash aria-hidden />
              삭제
            </button>
          </li>
        </ul>
      </BottomSheet>

      <ImageCropper
        file={cropFile}
        round
        onCancel={() => setCropFile(null)}
        onComplete={completeCrop}
      />
    </main>
  );
}
