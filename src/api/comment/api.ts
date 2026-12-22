import {http} from "@/api/client";

export type CommentOwner = {
  id?: string;
  _id?: string;
  username?: string;
  profileImage?: string;
};

export interface CommentItem {
  id?: string;
  _id?: string;
  text: string;
  parentComment?: string | null;
  owner?: CommentOwner | null;
  content: string;
  depth: number;
  isDeleted: boolean;
  shine: number;
  shinedUsers?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCommentRequest {
  text: string;
  parentComment?: string | null;
  content: string;
}

export interface UpdateCommentRequest {
  id: string;
  content: string;
}

export interface DeleteCommentResponse {
  message?: string;
}

export const getCommentsByTextId = (textId: string) =>
  http.get<CommentItem[]>(`/text/comments/${textId}`);

export const postComment = (payload: CreateCommentRequest) =>
  http.post<CommentItem>("/comment", payload);

export const patchComment = ({id, content}: UpdateCommentRequest) =>
  http.patch<CommentItem>(`/comment/${id}`, {content});

export const postCommentShine = (commentId: string) =>
  http.post<CommentItem>(`/comment/${commentId}/shine`);

export const deleteCommentShine = (commentId: string) =>
  http.delete<CommentItem>(`/comment/${commentId}/shine`);

export const deleteComment = (commentId: string) =>
  http.delete<DeleteCommentResponse>(`/comment/${commentId}`);
