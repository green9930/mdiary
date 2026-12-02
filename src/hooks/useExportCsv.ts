import { useMutation } from "@tanstack/react-query";

import { getExpensesCsv } from "@/api/exportAPIs";
import { convertToKSTStr } from "@/lib/date";
import { convertExportFileName, saveBlobAsFile } from "@/lib/exportUtils";

/** CSV 내보내기 (화면 명세 SC-10). 받으면 오늘(한국 시간) 날짜 이름의 파일로 저장한다 */
export const useExportCsv = () =>
  useMutation({
    mutationFn: getExpensesCsv,
    onSuccess: (blob) =>
      saveBlobAsFile(blob, convertExportFileName(convertToKSTStr())),
  });
