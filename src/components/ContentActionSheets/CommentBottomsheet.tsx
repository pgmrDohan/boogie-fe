import {type FormEvent, useEffect, useMemo, useRef, useState} from "react";
import {useNavigate} from "react-router";

import {isHttpError} from "@/api/client";
import {
  type CommentItem as CommentData,
  useCommentsByTextIdQuery,
  useCreateCommentMutation,
  useDeleteCommentMutation,
  useShineCommentMutation,
  useUnshineCommentMutation,
  useUpdateCommentMutation,
} from "@/api/comment";
import {useCreateReportMutation} from "@/api/report";
import {useUserInfoQuery} from "@/api/user";
import {
  IconProfileEdit,
  IconProfileTrash,
  IconSend,
  IconWarning,
} from "@/assets/icons";
import {BottomSheet} from "@/components/BottomSheet";
import {useDialog} from "@/components/Dialog";

import {
  CommentItem,
  getCommentOwnerId,
  getCommentOwnerName,
  type SheetComment,
} from "./CommentItem";
import {MenuBottomsheet} from "./MenuBottomsheet";
import {ReportBottomsheet} from "./ReportBottomsheet";
import {SheetHeader} from "./SheetHeader";
import type {ContentMenuAction, ContentSheetProps} from "./types";

import styles from "./CommentBottomsheet.module.scss";

type CommentBottomsheetProps = ContentSheetProps & {
  textId?: string;
  // The text's author, to mark their comments with "지은이".
  textOwnerId?: string | {id?: string; _id?: string} | null;
  // Shown in the title. The comment list itself comes from the API.
  commentCount?: number;
  // Called with the new count after a comment is created or deleted, for
  // screens that keep the count locally (Flip).
  onCommentCountChange?: (nextCount: number) => void;
};

type ShineState = {isShined: boolean; shineCount: number};

const resolveOwnerId = (value?: string | {id?: string; _id?: string} | null) =>
  !value
    ? ""
    : typeof value === "string"
      ? value
      : (value.id ?? value._id ?? "");

// Root comments, each followed by its replies (depth first).
const buildThreads = (comments: CommentData[]) => {
  const normalized = comments
    .map((comment): SheetComment => ({
      ...comment,
      commentId: comment.id ?? comment._id ?? "",
    }))
    .filter((comment) => comment.commentId);

  const children = new Map<string, SheetComment[]>();
  const roots: SheetComment[] = [];
  for (const comment of normalized) {
    const parentId =
      typeof comment.parentComment === "string" ? comment.parentComment : null;
    if (parentId)
      children.set(parentId, [...(children.get(parentId) ?? []), comment]);
    else roots.push(comment);
  }

  return roots.map((root) => {
    const items: SheetComment[] = [];
    const visit = (comment: SheetComment) => {
      items.push(comment);
      children.get(comment.commentId)?.forEach(visit);
    };
    visit(root);
    return {id: root.commentId, items};
  });
};

// Comment list with reply, edit, delete, report and 빛내기, plus a composer
// that stays at the bottom of the sheet.
export const CommentBottomsheet = ({
  open,
  onClose,
  textId,
  textOwnerId,
  commentCount = 0,
  onCommentCountChange,
}: CommentBottomsheetProps) => {
  const navigate = useNavigate();
  const dialog = useDialog();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [draft, setDraft] = useState("");
  const [replyTarget, setReplyTarget] = useState<SheetComment | null>(null);
  const [editingComment, setEditingComment] = useState<SheetComment | null>(
    null,
  );
  const [selectedComment, setSelectedComment] = useState<SheetComment | null>(
    null,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [shineOverrides, setShineOverrides] = useState<
    Record<string, ShineState>
  >({});

  const {data: user} = useUserInfoQuery();
  const {data: comments = [], isLoading} = useCommentsByTextIdQuery(textId);
  const createComment = useCreateCommentMutation();
  const updateComment = useUpdateCommentMutation({textId: textId ?? ""});
  const deleteComment = useDeleteCommentMutation({textId: textId ?? ""});
  const shineComment = useShineCommentMutation();
  const unshineComment = useUnshineCommentMutation();
  const createReport = useCreateReportMutation();

  const threads = useMemo(() => buildThreads(comments), [comments]);
  const authorId = resolveOwnerId(textOwnerId);
  const myUserId = user?.id;
  const isSubmitting = createComment.isPending || updateComment.isPending;
  const mentionPrefix =
    !editingComment && replyTarget
      ? `@${getCommentOwnerName(replyTarget.owner)}`
      : "";
  const isMySelectedComment =
    !!selectedComment && getCommentOwnerId(selectedComment.owner) === myUserId;

  // Starting a reply or an edit puts the cursor in the composer.
  useEffect(() => {
    const input = inputRef.current;
    if (!input || (!replyTarget && !editingComment)) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [replyTarget, editingComment]);

  const setShineState = (
    commentId: string,
    isShined: boolean,
    shineCount: number,
  ) =>
    setShineOverrides((current) => ({
      ...current,
      [commentId]: {isShined, shineCount: Math.max(0, shineCount)},
    }));

  const handleShine = (
    comment: SheetComment,
    isShined: boolean,
    shineCount: number,
  ) => {
    const next = !isShined;
    const mutation = next ? shineComment : unshineComment;
    if (mutation.isPending) return;

    const nextCount = Math.max(0, shineCount + (next ? 1 : -1));
    setShineState(comment.commentId, next, nextCount);
    mutation.mutate(comment.commentId, {
      onSuccess: (data) =>
        setShineState(
          comment.commentId,
          data.shinedUsers?.includes(myUserId ?? "") ?? next,
          data.shine ?? nextCount,
        ),
      onError: (error) => {
        // 409: the server already had this state.
        if (isHttpError(error, 409)) {
          setShineState(comment.commentId, next, shineCount);
          return;
        }
        setShineState(comment.commentId, isShined, shineCount);
        dialog.alert(
          next
            ? "댓글 빛내기 중 문제가 발생했어요."
            : "댓글 빛내기 취소 중 문제가 발생했어요.",
          "오류",
        );
      },
    });
  };

  const handleReply = (comment: SheetComment) => {
    if (comment.depth >= 2 || comment.isDeleted) return;
    setReplyTarget(comment);
    setEditingComment(null);
    setDraft("");
  };

  const handleMenu = (comment: SheetComment) => {
    setSelectedComment(comment);
    setMenuOpen(true);
  };

  const handleProfile = (ownerId: string) => {
    if (!ownerId || ownerId === myUserId) return;
    onClose();
    navigate(`/users/${ownerId}`);
  };

  const handleEdit = () => {
    if (!selectedComment) return;
    setEditingComment(selectedComment);
    setReplyTarget(null);
    setDraft(selectedComment.content);
    setMenuOpen(false);
  };

  const handleDelete = async () => {
    if (!selectedComment || deleteComment.isPending) return;
    const confirmed = await dialog.confirm({
      title: "댓글을 삭제할까요?",
      confirmText: "삭제",
      cancelText: "취소",
      destructive: true,
    });
    if (!confirmed) return;

    deleteComment.mutate(selectedComment.commentId, {
      onSuccess: () => {
        setSelectedComment(null);
        setEditingComment(null);
        onCommentCountChange?.(Math.max(0, commentCount - 1));
      },
      onError: (error) => {
        if (isHttpError(error, 403))
          dialog.alert("내 댓글만 삭제할 수 있어요.", "오류");
        else if (isHttpError(error, 404))
          dialog.alert("댓글을 찾을 수 없어요.", "오류");
        else dialog.alert("댓글 삭제 중 문제가 발생했어요.", "오류");
      },
    });
    setMenuOpen(false);
  };

  const handleReportReason = async (reason: string) => {
    if (!selectedComment || createReport.isPending) return;
    try {
      await createReport.mutateAsync({
        targetType: "Comment",
        targetId: selectedComment.commentId,
        reason,
      });
      setReportOpen(false);
      setSelectedComment(null);
      dialog.alert("운영팀에 신고가 전달되었습니다.", "신고 접수");
    } catch {
      dialog.alert(
        "신고를 전달하지 못했습니다. 다시 시도해 주세요.",
        "신고 실패",
      );
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !textId || isSubmitting) return;

    if (editingComment) {
      updateComment.mutate(
        {id: editingComment.commentId, content: trimmed},
        {
          onSuccess: () => {
            setDraft("");
            setEditingComment(null);
          },
          onError: (error) => {
            if (isHttpError(error, 403))
              dialog.alert("내 댓글만 수정할 수 있어요.", "오류");
            else if (isHttpError(error, 404))
              dialog.alert("댓글을 찾을 수 없어요.", "오류");
            else dialog.alert("댓글 수정 중 문제가 발생했어요.", "오류");
          },
        },
      );
      return;
    }

    createComment.mutate(
      {
        text: textId,
        parentComment: replyTarget?.commentId ?? null,
        content: mentionPrefix ? `${mentionPrefix} ${trimmed}` : trimmed,
      },
      {
        onSuccess: () => {
          setDraft("");
          setReplyTarget(null);
          setEditingComment(null);
          onCommentCountChange?.(commentCount + 1);
        },
      },
    );
  };

  const menuActions: ContentMenuAction[] = isMySelectedComment
    ? [
        {
          key: "edit-comment",
          label: "수정",
          icon: IconProfileEdit,
          onPress: handleEdit,
        },
        {
          key: "delete-comment",
          label: "삭제",
          icon: IconProfileTrash,
          destructive: true,
          onPress: handleDelete,
        },
      ]
    : [
        {
          key: "report-comment",
          label: "신고",
          icon: IconWarning,
          onPress: () => {
            setMenuOpen(false);
            setReportOpen(true);
          },
        },
      ];

  return (
    <>
      <BottomSheet
        open={open}
        onClose={onClose}
        aria-label={`댓글 ${commentCount}`}
        className={styles.sheet}
      >
        <SheetHeader
          title={`댓글 ${commentCount}`}
          onClose={onClose}
          className={styles.header}
        />

        {threads.length > 0 ? (
          <ul className={styles.threads}>
            {threads.map((thread) => (
              <li key={thread.id} className={styles.thread}>
                {thread.items.map((comment) => {
                  const ownerId = getCommentOwnerId(comment.owner);
                  const override = shineOverrides[comment.commentId];
                  const isShined =
                    override?.isShined ??
                    comment.shinedUsers?.includes(myUserId ?? "") === true;
                  const shineCount = override?.shineCount ?? comment.shine ?? 0;
                  return (
                    <CommentItem
                      key={comment.commentId}
                      comment={comment}
                      myUserId={myUserId}
                      isAuthor={!!authorId && ownerId === authorId}
                      isShined={isShined}
                      shineCount={shineCount}
                      onReply={() => handleReply(comment)}
                      onMenu={() => handleMenu(comment)}
                      onProfile={() => handleProfile(ownerId)}
                      onShine={() => handleShine(comment, isShined, shineCount)}
                    />
                  );
                })}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>
            {isLoading ? "댓글을 불러오는 중입니다." : "첫 댓글을 남겨보세요."}
          </p>
        )}

        <form className={styles.composer} onSubmit={handleSubmit}>
          <label className={styles.inputRow}>
            {mentionPrefix && (
              <span className={styles.mention}>{mentionPrefix}</span>
            )}
            <textarea
              ref={inputRef}
              className={styles.input}
              rows={1}
              value={draft}
              placeholder="이 글의 감상을 남겨주세요"
              aria-label="댓글"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                // Backspace in an empty reply drops the @mention.
                if (event.key === "Backspace" && !draft && mentionPrefix)
                  setReplyTarget(null);
              }}
            />
          </label>
          <button
            type="submit"
            className={styles.send}
            aria-label="댓글 보내기"
            disabled={!draft.trim() || isSubmitting}
          >
            <IconSend />
          </button>
        </form>
      </BottomSheet>

      <MenuBottomsheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        actions={menuActions}
      />
      <ReportBottomsheet
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        isSubmitting={createReport.isPending}
        onSelectReason={handleReportReason}
      />
    </>
  );
};
