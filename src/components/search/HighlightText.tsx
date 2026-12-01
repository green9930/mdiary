import { splitMatches } from "@/lib/searchUtils";

interface HighlightTextProps {
  text: string;
  keyword: string;
}

// 검색어와 일치한 부분을 강조한다 (토큰 5-4 검색 강조: 면 highlight, 굵기 700). 대소문자 무시, 모든 일치
const HighlightText = ({ text, keyword }: HighlightTextProps) => {
  return splitMatches(text, keyword).map((part, index) =>
    part.isMatch ? (
      <mark key={index} className="bg-highlight font-bold text-inherit">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
};

export default HighlightText;
