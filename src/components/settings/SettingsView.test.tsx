import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SettingsView from "@/components/settings/SettingsView";
import { resetHistoryLayers } from "@/hooks/useHistoryLayer";
import { saveBlobAsFile } from "@/lib/exportUtils";
import { hardNavigate } from "@/lib/navigation";
import { createQueryClient } from "@/states/tanstackQuery/queryClient";

vi.mock("@/lib/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/navigation")>()),
  hardNavigate: vi.fn(),
}));
vi.mock("@/lib/authClient", () => ({
  authClient: { signOut: vi.fn() },
}));
vi.mock("@/lib/exportUtils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/exportUtils")>()),
  saveBlobAsFile: vi.fn(),
}));

interface ServerOptions {
  deleteFails?: boolean;
  exportFails?: boolean;
}

const CSV = "\uFEFF날짜,카테고리,제목,금액,내용,반복,회차\r\n";

const mockServer = ({
  deleteFails = false,
  exportFails = false,
}: ServerOptions = {}) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = new URL(String(input), "http://localhost");
    if (url.pathname === "/api/export")
      return exportFails
        ? Response.json({ code: "INTERNAL" }, { status: 500 })
        : new Response(CSV, {
            headers: { "Content-Type": "text/csv; charset=utf-8" },
          });
    if (url.pathname !== "/api/me")
      return Response.json({ code: "NOT_FOUND" }, { status: 404 });
    if (init?.method !== "DELETE")
      return Response.json({ code: "NOT_FOUND" }, { status: 404 });
    return deleteFails
      ? Response.json({ code: "INTERNAL" }, { status: 500 })
      : new Response(null, { status: 204 });
  });

const renderView = (theme: "system" | "light" | "dark" = "system") => {
  const client = createQueryClient({ onUnauthorized: () => {} });
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retry: false },
  });
  return render(
    <QueryClientProvider client={client}>
      <SettingsView email="user@gmail.com" theme={theme} />
    </QueryClientProvider>,
  );
};

// 열린 다이얼로그. 닫힌 다이얼로그도 DOM에 남아 있고, 확인·실패 다이얼로그는 제목이 같다
const openDialog = () => {
  const dialog = document.querySelector<HTMLElement>("dialog[open]");
  if (!dialog) throw new Error("열린 다이얼로그가 없습니다");
  return dialog;
};
const isClosed = () => document.querySelector("dialog[open]") === null;

// showModal로 열리면 바깥이 가려지므로 hidden까지 찾는다
const dialogButton = (name: string) =>
  within(openDialog()).getByRole("button", { name, hidden: true });

const check = () =>
  userEvent.click(
    within(openDialog()).getByRole("checkbox", {
      name: "위 내용을 확인했습니다.",
      hidden: true,
    }),
  );

const openWithdraw = async () => {
  await userEvent.click(screen.getByRole("button", { name: "회원 탈퇴" }));
  await waitFor(() => openDialog());
  return openDialog();
};

beforeEach(async () => {
  vi.clearAllMocks();
  await new Promise((resolve) => setTimeout(resolve, 20));
  resetHistoryLayers();
});

afterEach(() => {
  vi.restoreAllMocks();
  onlineManager.setOnline(true);
  delete document.documentElement.dataset.theme;
  document.cookie = "theme=; max-age=0; path=/";
});

describe("SettingsView (화면 명세 SC-10)", () => {
  it("계정 이메일, 화면 모드, [로그아웃], [회원 탈퇴]를 보여준다", () => {
    renderView("dark");

    expect(screen.getByRole("heading", { name: "설정" })).toBeInTheDocument();
    expect(screen.getByText("user@gmail.com")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "다크" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "로그아웃" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "회원 탈퇴" }),
    ).toBeInTheDocument();
  });

  it("화면 모드를 누르면 바로 적용한다", async () => {
    renderView();

    await userEvent.click(screen.getByRole("radio", { name: "다크" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.getByRole("radio", { name: "다크" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("[회원 탈퇴]는 서버에 묻지 않고 확인 다이얼로그를 열고, 체크해야 [탈퇴하기]를 누를 수 있다", async () => {
    const fetch = mockServer();
    renderView();

    const dialog = await openWithdraw();
    expect(fetch).not.toHaveBeenCalled();
    expect(dialog).toHaveTextContent(
      "계정과 지출 기록이 모두 삭제되며 되돌릴 수 없습니다.",
    );
    expect(dialogButton("탈퇴하기")).toBeDisabled();

    await check();
    expect(dialogButton("탈퇴하기")).toBeEnabled();
  });

  it("오프라인이면 체크해도 [탈퇴하기]를 누를 수 없다", async () => {
    mockServer();
    renderView();
    await openWithdraw();
    await check();
    expect(dialogButton("탈퇴하기")).toBeEnabled();

    act(() => onlineManager.setOnline(false));
    expect(dialogButton("탈퇴하기")).toBeDisabled();
  });

  it("[취소]로 닫았다 다시 열면 체크가 풀려 있다", async () => {
    mockServer();
    renderView();

    await openWithdraw();
    await check();
    await userEvent.click(dialogButton("취소"));
    await waitFor(() => expect(isClosed()).toBe(true));

    await openWithdraw();
    expect(dialogButton("탈퇴하기")).toBeDisabled();
  });

  it("[탈퇴하기]가 성공하면 로그인 화면(탈퇴 안내)으로 새로 불러온다", async () => {
    const fetch = mockServer();
    renderView();

    await openWithdraw();
    await check();
    await userEvent.click(dialogButton("탈퇴하기"));

    await waitFor(() =>
      expect(hardNavigate).toHaveBeenCalledWith("/login?reason=withdrawn"),
    );
    expect(fetch).toHaveBeenCalledWith(
      "/api/me",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("탈퇴에 실패하면 알림 다이얼로그, [확인] 후 설정 화면 그대로", async () => {
    mockServer({ deleteFails: true });
    renderView();

    await openWithdraw();
    await check();
    await userEvent.click(dialogButton("탈퇴하기"));

    await waitFor(() =>
      expect(openDialog()).toHaveTextContent(
        "탈퇴하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      ),
    );
    await userEvent.click(dialogButton("확인"));
    await waitFor(() => expect(isClosed()).toBe(true));
    expect(hardNavigate).not.toHaveBeenCalled();
  });

  describe("CSV 내보내기", () => {
    const exportButton = () =>
      screen.getByRole("button", { name: "CSV로 내보내기" });

    beforeEach(() => {
      vi.useFakeTimers({
        now: new Date("2026-12-02T00:00:00Z"),
        toFake: ["Date"],
      });
    });
    afterEach(() => vi.useRealTimers());

    it("누르면 CSV를 받아 오늘 날짜 이름의 파일로 저장한다", async () => {
      const fetch = mockServer();
      renderView();

      await userEvent.click(exportButton());

      await waitFor(() => expect(saveBlobAsFile).toHaveBeenCalledOnce());
      const [blob, fileName] = vi.mocked(saveBlobAsFile).mock.calls[0] ?? [];
      expect(fileName).toBe("dasseum-2026-12-02.csv");
      expect(await (blob as Blob).text()).toContain("날짜,카테고리,제목");
      expect(String(fetch.mock.calls[0]?.[0])).toBe("/api/export");
    });

    it("받는 동안에는 버튼을 누를 수 없다", async () => {
      vi.spyOn(globalThis, "fetch").mockImplementation(
        () => new Promise(() => {}),
      );
      renderView();

      await userEvent.click(exportButton());

      expect(exportButton()).toBeDisabled();
      expect(exportButton()).toHaveAttribute("aria-busy", "true");
    });

    it("실패하면 알림 다이얼로그, [확인]으로 닫는다", async () => {
      mockServer({ exportFails: true });
      renderView();

      await userEvent.click(exportButton());

      await waitFor(() =>
        expect(openDialog()).toHaveTextContent(
          "내보내지 못했습니다. 잠시 후 다시 시도해 주세요.",
        ),
      );
      expect(saveBlobAsFile).not.toHaveBeenCalled();
      await userEvent.click(dialogButton("확인"));
      await waitFor(() => expect(isClosed()).toBe(true));
    });

    it("오프라인이면 누를 수 없다", () => {
      mockServer();
      renderView();

      act(() => onlineManager.setOnline(false));
      expect(exportButton()).toBeDisabled();
    });
  });
});
