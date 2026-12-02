import { convertToKSTStr } from "@/lib/date";
import {
  convertExportCsv,
  convertExportFileName,
  convertExportRow,
} from "@/lib/exportUtils";
import { withApiErrors } from "@/server/apiResponse";
import { getExportExpenses } from "@/server/exportService";
import { getSessionUser, unauthorized } from "@/server/session";

// CSV 내보내기 (화면 명세 SC-10, 데이터 아키텍처 8-1): 오늘(한국 시간)까지의 기록 전체를 첨부 파일로
export const GET = withApiErrors(async () => {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const today = convertToKSTStr();
  const expenses = await getExportExpenses(user.id, today);
  return new Response(convertExportCsv(expenses.map(convertExportRow)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${convertExportFileName(today)}"`,
      "Cache-Control": "no-store",
    },
  });
});
