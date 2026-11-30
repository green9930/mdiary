"use client";

import { type ReactNode, type Ref, useId } from "react";

import CharCounter from "@/components/elements/CharCounter";
import Field, { fieldMessageId } from "@/components/elements/Field";
import { useNormalizedInput } from "@/hooks/useNormalizedInput";
import { cn } from "@/lib/cn";
import { clampChars, countChars } from "@/lib/text";
import {
  INPUT_BOX_CLASS,
  INPUT_CONTROL_CLASS,
  INPUT_SIZE_CLASSES,
  INPUT_STATE_CLASSES,
} from "@/shared/styleConstants";
import type { InputSizeType } from "@/types/styleTypes";

interface TextInputProps {
  value: string;
  onValueChange: (value: string) => void;
  label?: ReactNode;
  /** 오류 문구. 있으면 오류 테두리와 함께 입력칸 아래에 보인다 */
  error?: string;
  hint?: ReactNode;
  /** 글자 수 한도. 있으면 카운터를 보여 주고 한도에서 입력을 막는다 */
  maxLength?: number;
  /** false면 한도에서 막기만 하고 카운터는 숨긴다 (검색 입력) */
  showCounter?: boolean;
  /** 입력칸 오른쪽 안쪽의 단위 (원·개월·회) */
  unit?: string;
  /** 단위·카운터 뒤에 붙는 요소 (검색 지우기 버튼 등) */
  trailing?: ReactNode;
  /** 입력칸 바깥 오른쪽의 버튼 (금액 [계산]). 오류 문구는 입력칸과 버튼 아래에 보인다 */
  action?: ReactNode;
  /** 숫자 키패드를 띄우고 입력값을 숫자 글꼴(Rubik)로 보인다 (금액) */
  numeric?: boolean;
  /** 높이: lg 48 (기본) · md 40 */
  size?: InputSizeType;
  /** 없으면 자동으로 만든다. 라벨·오류 문구 연결에 쓴다 */
  id?: string;
  placeholder?: string;
  /** 보이는 라벨이 없을 때 입력칸 이름 (검색 입력) */
  "aria-label"?: string;
  /** 키보드 엔터 키 모양 (검색 입력은 search) */
  enterKeyHint?: "search";
  /** 입력칸 요소 (포커스를 옮길 때) */
  ref?: Ref<HTMLInputElement>;
  disabled?: boolean;
  /** 칸을 벗어날 때 (벗어날 때마다 검증하는 폼에서 쓴다) */
  onBlur?: () => void;
  /** 칸에 들어올 때 (자주 쓴 제목 추천을 여는 데 쓴다) */
  onFocus?: () => void;
}

// 한 줄 텍스트 입력 (와이어프레임 CG ②③, 토큰 5-2)
const TextInput = ({
  value,
  onValueChange,
  label,
  error,
  hint,
  maxLength,
  showCounter = true,
  unit,
  trailing,
  action,
  numeric = false,
  size = "lg",
  id,
  placeholder,
  "aria-label": ariaLabel,
  enterKeyHint,
  ref,
  disabled = false,
  onBlur,
  onFocus,
}: TextInputProps) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const handlers = useNormalizedInput<HTMLInputElement>(onValueChange, (v) =>
    maxLength === undefined ? v : clampChars(v, maxLength),
  );

  const state = disabled ? "disabled" : error ? "invalid" : "default";

  const BoxComponent = (
    <div
      className={cn(
        INPUT_BOX_CLASS,
        INPUT_SIZE_CLASSES[size],
        "items-center",
        INPUT_STATE_CLASSES[state],
      )}
    >
      <input
        ref={ref}
        id={inputId}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        enterKeyHint={enterKeyHint}
        inputMode={numeric ? "numeric" : undefined}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? fieldMessageId(inputId) : undefined}
        className={cn("h-full", numeric && "font-num", INPUT_CONTROL_CLASS)}
        onBlur={onBlur}
        onFocus={onFocus}
        onChange={handlers.onChange}
        onCompositionStart={handlers.onCompositionStart}
        onCompositionEnd={handlers.onCompositionEnd}
      />
      {unit && <span className="shrink-0 text-text02">{unit}</span>}
      {maxLength !== undefined && showCounter && (
        <CharCounter count={countChars(value)} max={maxLength} />
      )}
      {trailing}
    </div>
  );

  return (
    <Field id={inputId} label={label} error={error} hint={hint}>
      {action ? (
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">{BoxComponent}</div>
          <div className="shrink-0">{action}</div>
        </div>
      ) : (
        BoxComponent
      )}
    </Field>
  );
};

export default TextInput;
