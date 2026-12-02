"use client";

import { useState } from "react";

import { isUnauthorized } from "@/api/apiClient";
import Button from "@/components/elements/Button";
import Checkbox from "@/components/elements/Checkbox";
import AlertDialog from "@/components/overlays/AlertDialog";
import Dialog from "@/components/overlays/Dialog";
import { useDeleteAccount } from "@/hooks/useDeleteAccount";
import { useOnline } from "@/hooks/useOnline";
import { BTN_TEXTS, DIALOG_TEXTS } from "@/shared/sharedConstants";

// [회원 탈퇴] (화면 명세 SC-10, 와이어프레임 SC-10 ②~④).
// 확인 다이얼로그에서 체크해야 [탈퇴하기]를 누를 수 있다
const WithdrawButton = () => {
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [failed, setFailed] = useState(false);
  const online = useOnline();

  const openDialog = () => {
    setChecked(false);
    setOpen(true);
  };

  const withdraw = useDeleteAccount();

  const confirmWithdraw = () =>
    withdraw.mutate(undefined, {
      // 401은 QueryClient가 로그인으로 보내므로 알림을 띄우지 않는다
      onError: (error) => {
        setOpen(false);
        if (!isUnauthorized(error)) setFailed(true);
      },
    });
  // 성공하면 페이지를 옮기는 동안에도 막아 둔다
  const deleting = withdraw.isPending || withdraw.isSuccess;

  return (
    <>
      <Button variant="text" size="sm" onClick={openDialog}>
        {BTN_TEXTS.withdraw}
      </Button>
      <Dialog
        open={open}
        title={DIALOG_TEXTS.withdrawTitle}
        confirmLabel={BTN_TEXTS.withdrawConfirm}
        confirmVariant="danger"
        confirmDisabled={!checked || !online}
        onConfirm={confirmWithdraw}
        cancelLabel={BTN_TEXTS.cancel}
        onCancel={() => setOpen(false)}
        loading={deleting}
      >
        <div className="flex flex-col items-center gap-2">
          <p>{DIALOG_TEXTS.withdrawBody}</p>
          <Checkbox
            checked={checked}
            onCheckedChange={setChecked}
            disabled={deleting}
          >
            {DIALOG_TEXTS.withdrawCheck}
          </Checkbox>
        </div>
      </Dialog>
      <AlertDialog
        open={failed}
        title={DIALOG_TEXTS.withdrawTitle}
        onClose={() => setFailed(false)}
      >
        {DIALOG_TEXTS.withdrawFailed}
      </AlertDialog>
    </>
  );
};

export default WithdrawButton;
