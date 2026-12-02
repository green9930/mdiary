# 다씀 (Money Diary)

**"내가 얼마 썼는지만 알고 싶을 때."** 지출 기록과 조회에 집중한 모바일 가계부입니다.

- 모바일 웹 + PWA (홈 화면에 설치해 앱처럼 사용)
- 라이트·다크 모드 지원 (시스템 설정 따름 / 라이트 / 다크)
- 서비스: https://dasseum.vercel.app

| 로그인                                  | 달력                                     | 카테고리별                                       | 검색                                   | 기록하기                                | 설정                                     |
| --------------------------------------- | ---------------------------------------- | ------------------------------------------------ | -------------------------------------- | --------------------------------------- | ---------------------------------------- |
| ![로그인](docs/images/readme/login.png) | ![달력](docs/images/readme/calendar.png) | ![카테고리별](docs/images/readme/categories.png) | ![검색](docs/images/readme/search.png) | ![기록하기](docs/images/readme/new.png) | ![설정](docs/images/readme/settings.png) |

> 스크린샷은 라이트 모드, 예시 데이터입니다.

## 주요 기능

- **월간 달력**: 날짜별·월 합계, 스와이프로 달 이동, 하루 목록
- **지출 기록**: 제목 추천, 카테고리 10종, 금액 계산기(끝전 처리, 계산식 기록)
- **반복 기록**: 정기지출(N개월 / 계속), 할부(회차·총액). 이번 건 / 이후 전체 / 이 건부터 N개월 범위로 수정·삭제
- **카테고리별**: 기간 선택, 카테고리 비중 그래프, 필터·정렬, 무한 스크롤
- **검색**: 제목·내용 자동 검색, 기간 선택, 일치 강조, 결과 건수·합계
- **설정**: 화면 모드, CSV 내보내기(엑셀에서 열 수 있는 백업 파일), 로그아웃, 회원 탈퇴
- **기타**: Google 로그인, 오프라인 안내, 404

## 기술 스택

| 영역       | 사용                                                                              |
| ---------- | --------------------------------------------------------------------------------- |
| 프론트엔드 | Next.js 16 (App Router), React 19, TypeScript 6, TanStack Query 5, Tailwind CSS 4 |
| 서버·DB    | Next.js Route Handlers, Prisma 7, Neon Postgres 18, Better Auth (Google)          |
| 검증       | zod 4 (서버·클라이언트 같은 스키마)                                               |
| 테스트     | Vitest 5, Testing Library, Playwright, Docker Postgres                            |
| 도구       | pnpm 12, ESLint 10, Prettier 3, lefthook, GitHub Actions                          |
| 배포       | Vercel (+ Cron), Neon                                                             |

## 시작하기

Node 24, pnpm 12, Docker가 필요합니다. `.env`는 `.env.example`을 참고해 만듭니다.

```bash
nvm install && nvm use
corepack enable
pnpm install          # 패키지, git hook, Prisma 클라이언트
pnpm db:up            # 로컬 Postgres (Docker)
pnpm dev              # 개발 서버
```

```bash
pnpm lint && pnpm typecheck
pnpm test             # 단위·컴포넌트
pnpm test:db          # DB
pnpm test:e2e         # E2E
```

전체 명령은 [`docs/04-dev/2026-11-04-01-dev-commands.md`](docs/04-dev/2026-11-04-01-dev-commands.md)에 있습니다.

## 문서

AI(Claude Code)로 기획·설계·구현하고, 규칙과 자동 검사로 결과를 통제하며 만든 과정을 단계별 문서로 남겼습니다.

| 단계               | 문서                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| 1. 서비스 기획     | [`docs/01-product/`](docs/01-product/)                                                         |
| 2. 화면 구성안     | [`docs/02-screens/`](docs/02-screens/) (화면 기능 명세, 와이어프레임, 디자인 토큰)             |
| 3. 데이터 아키텍처 | [`docs/03-data/`](docs/03-data/)                                                               |
| 4. 개발 준비       | [`docs/04-dev/`](docs/04-dev/) (코드 규약, 구현 계획, 명령어)                                  |
| 6. 회고            | [`docs/06-retro/2026-12-02-01-retrospective.md`](docs/06-retro/2026-12-02-01-retrospective.md) |

작업 규칙은 [`CLAUDE.md`](CLAUDE.md)에 있습니다.
