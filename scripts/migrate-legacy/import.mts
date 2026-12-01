// 구버전 데이터 이전 (데이터 아키텍처 10장 3~5단계).
//   LEGACY_TARGET_DATABASE_URL=<대상 DB 주소> pnpm migrate:import --file <내보낸 JSON> --email <대상 계정 이메일> [--apply --yes]
// 기본은 확인 실행이다: 건수·월별 합계·변환하지 못한 문서를 보여 주고 DB에 쓰지 않는다.
// 대상 계정에 이미 기록이 있으면 DB의 월별 합계와 대조한다 (이전 뒤 대조에도 쓴다).
// --apply면 한 트랜잭션으로 넣는다. 대상 DB·계정·건수를 보여 주고 --yes가 있어야 진행한다
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../src/generated/prisma/client";
import {
  convertLegacyExpenses,
  type LegacyExpenseDoc,
  type MonthSummary,
  summarizeByMonth,
} from "../../src/lib/legacyUtils";
import {
  importLegacyExpenses,
  LegacyImportError,
  summarizeStoredByMonth,
} from "../../src/server/legacyImportService";

const { values } = parseArgs({
  options: {
    file: { type: "string" },
    email: { type: "string" },
    apply: { type: "boolean", default: false },
    yes: { type: "boolean", default: false },
  },
});

const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

const file = values.file ?? fail("--file <내보낸 JSON 경로>가 필요합니다.");
const email = values.email ?? fail("--email <대상 계정 이메일>이 필요합니다.");
const databaseUrl =
  process.env.LEGACY_TARGET_DATABASE_URL ??
  fail("LEGACY_TARGET_DATABASE_URL에 대상 DB 주소를 넣어 주세요.");

const formatWon = (value: number) => `${value.toLocaleString("ko-KR")}원`;

const printSummary = (title: string, summary: MonthSummary[]) => {
  console.log(`\n[${title}]`);
  console.table(
    summary.map(({ month, count, total }) => ({
      월: month,
      건수: count,
      합계: formatWon(total),
    })),
  );
};

// 월별 건수·합계를 맞대어 다른 달만 보여 준다
const compare = (legacy: MonthSummary[], stored: MonthSummary[]) => {
  const months = [
    ...new Set([...legacy, ...stored].map(({ month }) => month)),
  ].sort();
  const find = (list: MonthSummary[], month: string) =>
    list.find((summary) => summary.month === month) ?? {
      month,
      count: 0,
      total: 0,
    };
  const diffs = months
    .map((month) => ({
      before: find(legacy, month),
      after: find(stored, month),
    }))
    .filter(
      ({ before, after }) =>
        before.count !== after.count || before.total !== after.total,
    );
  if (diffs.length === 0) {
    console.log("\n대조: 모든 달의 건수·합계가 같습니다.");
    return true;
  }
  console.log("\n대조: 다른 달이 있습니다.");
  console.table(
    diffs.map(({ before, after }) => ({
      월: before.month,
      "구버전 건수": before.count,
      "새 서비스 건수": after.count,
      "구버전 합계": formatWon(before.total),
      "새 서비스 합계": formatWon(after.total),
    })),
  );
  return false;
};

const docs = JSON.parse(readFileSync(file, "utf8")) as LegacyExpenseDoc[];
const { expenses, failures } = convertLegacyExpenses(docs);
const legacySummary = summarizeByMonth(expenses);

console.log(
  `문서 ${docs.length}건: 옮길 수 있음 ${expenses.length}건, 변환하지 못함 ${failures.length}건`,
);
printSummary("옮길 기록의 월별 건수·합계", legacySummary);
if (failures.length > 0) {
  // 개인 데이터라 제목·내용은 보여 주지 않는다. 문서 id로 JSON에서 찾아 고친다
  console.log("\n[변환하지 못한 문서] (JSON을 고친 뒤 다시 실행하세요)");
  console.table(
    failures.map(({ id, date, errors }) => ({
      문서: id,
      날짜: date,
      오류: Object.entries(errors)
        .map(([field, code]) => `${field}: ${code}`)
        .join(", "),
    })),
  );
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

try {
  if (!values.apply) {
    const user = await db.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) console.log(`\n대상 계정(${email})이 아직 없습니다.`);
    else if ((await db.expense.count({ where: { userId: user.id } })) > 0)
      compare(legacySummary, await summarizeStoredByMonth(db, user.id));
    console.log(
      "\n확인 실행이라 DB에 쓰지 않았습니다. 넣으려면 --apply --yes를 붙이세요.",
    );
  } else {
    if (failures.length > 0)
      fail("\n변환하지 못한 문서가 있어 넣지 않았습니다.");
    const host = new URL(databaseUrl).host;
    if (!values.yes)
      fail(
        `\n대상 DB ${host}, 계정 ${email}에 ${expenses.length}건을 넣습니다. 맞으면 --yes를 붙여 다시 실행하세요.`,
      );
    const { userId, inserted } = await importLegacyExpenses(db, {
      email,
      expenses,
    });
    console.log(`\n${host}의 ${email}에 ${inserted}건을 넣었습니다.`);
    const matched = compare(
      legacySummary,
      await summarizeStoredByMonth(db, userId),
    );
    if (!matched) process.exitCode = 1;
  }
} catch (error) {
  if (error instanceof LegacyImportError)
    fail(
      error.code === "USER_NOT_FOUND"
        ? `\n대상 계정(${email})이 없습니다. 새 서비스에 먼저 Google로 가입하세요.`
        : `\n대상 계정(${email})에 이미 기록이 있어 넣지 않았습니다 (두 번 넣지 않기).`,
    );
  throw error;
} finally {
  await db.$disconnect();
}
