import {http} from "@/api/client";

export type ReportTargetType = "User" | "Text" | "Comment";

export interface CreateReportRequest {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
}

export interface ReportResponse {
  success: boolean;
  message: string;
}

export const postReport = ({
  targetType,
  targetId,
  reason,
}: CreateReportRequest) =>
  http.post<ReportResponse>("/report", {targetType, targetId, reason});
