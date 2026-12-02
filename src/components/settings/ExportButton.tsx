"use client";

import { useState } from "react";

import { isUnauthorized } from "@/api/apiClient";
import Button from "@/components/elements/Button";
import AlertDialog from "@/components/overlays/AlertDialog";
import { useExportCsv } from "@/hooks/useExportCsv";
import { useOnline } from "@/hooks/useOnline";
import { BTN_TEXTS, DIALOG_TEXTS } from "@/shared/sharedConstants";

// [CSV로 내보내기] (화면 명세 SC-10): 오늘까지의 기록 전체를 CSV 파일로 받는다
const ExportButton = () => {
  const online = useOnline();
  const [failed, setFailed] = useState(false);

  const download = useExportCsv();

  const exportCsv = () =>
    download.mutate(undefined, {
      // 401은 QueryClient가 로그인으로 보내므로 알림을 띄우지 않는다
      onError: (error) => {
        if (!isUnauthorized(error)) setFailed(true);
      },
    });

  return (
    <>
      <Button
        variant="secondary"
        size="lg"
        loading={download.isPending}
        disabled={!online}
        onClick={exportCsv}
      >
        {BTN_TEXTS.exportCsv}
      </Button>
      <AlertDialog
        open={failed}
        title={DIALOG_TEXTS.exportTitle}
        onClose={() => setFailed(false)}
      >
        {DIALOG_TEXTS.exportFailed}
      </AlertDialog>
    </>
  );
};

export default ExportButton;
