import SearchView from "@/components/search/SearchView";
import { convertToKSTStr } from "@/lib/date";
import { requireSessionUser } from "@/server/session";
import { PATHS } from "@/shared/sharedConstants";

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// 검색 (화면 명세 SC-05). 쿼리 q·from·to·period는 SearchView가 읽고 고친다
const SearchPage = async ({ searchParams }: SearchPageProps) => {
  const query = new URLSearchParams(
    Object.entries(await searchParams).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  ).toString();
  await requireSessionUser(query ? `${PATHS.search}?${query}` : PATHS.search);

  return <SearchView today={convertToKSTStr()} />;
};

export default SearchPage;
