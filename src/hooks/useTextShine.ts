import {useState} from "react";

import {isHttpError} from "@/api/client";
import {useShineTextMutation, useUnshineTextMutation} from "@/api/article";
import {useDialog} from "@/components";

type ShineState = {textId: string; isShined: boolean; count: number};

// "빛내기" (like) toggle with an optimistic update. The server values come in
// as props; a local override only exists between a tap and the response.
export const useTextShine = ({
  textId,
  initialShineCount = 0,
  initialIsShined = false,
}: {
  textId?: string;
  initialShineCount?: number;
  initialIsShined?: boolean;
}) => {
  const dialog = useDialog();
  const [override, setOverride] = useState<ShineState | null>(null);
  const shine = useShineTextMutation();
  const unshine = useUnshineTextMutation();

  const current =
    override && override.textId === textId
      ? override
      : {
          textId: textId ?? "",
          isShined: initialIsShined,
          count: initialShineCount,
        };

  const handleShinePress = () => {
    if (!textId || shine.isPending || unshine.isPending) return;

    const next = !current.isShined;
    const optimistic = {
      textId,
      isShined: next,
      count: Math.max(0, current.count + (next ? 1 : -1)),
    };
    setOverride(optimistic);

    (next ? shine : unshine).mutate(textId, {
      onSuccess: (data) => {
        if (typeof data.shine === "number")
          setOverride({...optimistic, count: data.shine});
      },
      onError: (error) => {
        // 409: the server already had the target state; it was not counted again.
        if (isHttpError(error, 409)) {
          setOverride({...optimistic, count: current.count});
          return;
        }
        setOverride(current);
        dialog.alert(
          next
            ? "빛내기 중 문제가 발생했어요."
            : "빛내기 취소 중 문제가 발생했어요.",
          "오류",
        );
      },
    });
  };

  return {
    shineCount: current.count,
    isShined: current.isShined,
    isPending: shine.isPending || unshine.isPending,
    handleShinePress,
  };
};
