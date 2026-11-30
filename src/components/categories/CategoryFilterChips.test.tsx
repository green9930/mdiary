import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CategoryFilterChips from "@/components/categories/CategoryFilterChips";

const setup = (selected: "FOOD" | null) => {
  const onSelect = vi.fn();
  render(<CategoryFilterChips selected={selected} onSelect={onSelect} />);
  return { onSelect };
};

describe("CategoryFilterChips (화면 명세 SC-04 카테고리 필터 칩, 와이어프레임 ⑤)", () => {
  it("전체 + 카테고리 10개를 고정 순서로, 고른 칩을 눌린 상태로", () => {
    setup(null);
    const group = screen.getByRole("group", { name: "카테고리 필터" });
    expect(group).toHaveTextContent(
      "전체식비가전교통의료의류미용문화교육생활기타",
    );
    expect(screen.getByRole("button", { name: "전체" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("칩을 누르면 그 카테고리, [전체]는 null", async () => {
    const { onSelect } = setup("FOOD");
    await userEvent.click(screen.getByRole("button", { name: "교육" }));
    expect(onSelect).toHaveBeenLastCalledWith("EDUCATION");
    await userEvent.click(screen.getByRole("button", { name: "전체" }));
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });
});
