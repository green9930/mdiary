// 구버전 데이터 내보내기 (데이터 아키텍처 10장 2단계). 사용자가 로컬에서 한 번 실행한다.
//   GOOGLE_APPLICATION_CREDENTIALS=<서비스 계정 키 경로> pnpm migrate:export --username <표시 이름> --out <저장소 밖 경로.json>
// 서비스 계정 키와 결과 JSON은 저장소에 두지 않는다. 출력은 건수만 보여 준다
import { writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const { values } = parseArgs({
  options: {
    username: { type: "string" },
    out: { type: "string" },
  },
});

const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

const username =
  values.username ?? fail("--username <구버전 표시 이름>이 필요합니다.");
const out = resolve(
  values.out ?? fail("--out <저장할 JSON 경로>가 필요합니다."),
);
if (!relative(process.cwd(), out).startsWith(".."))
  fail(
    "개인 데이터가 저장소에 들어가지 않도록 --out은 저장소 밖 경로로 주세요.",
  );
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS)
  fail("GOOGLE_APPLICATION_CREDENTIALS에 서비스 계정 키 경로를 넣어 주세요.");

initializeApp({ credential: applicationDefault() });
const snapshot = await getFirestore()
  .collection("expend")
  .where("username", "==", username)
  .get();

const docs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
writeFileSync(out, `${JSON.stringify(docs, null, 2)}\n`);
console.log(`${docs.length}건을 저장했습니다: ${out}`);
