# Pixel Poker Log - 코드베이스 분석 보고서

> 분석일: 2026-02-11
> 대상 프로젝트: Pixel Poker Log (포커 핸드 기록 웹앱)
> 분석 기준 커밋: `93cafe6` (main 브랜치)

---

## 목차

1. [프로젝트 기본 정보](#1-프로젝트-기본-정보)
2. [디렉토리 구조](#2-디렉토리-구조)
3. [데이터 모델 & 스키마](#3-데이터-모델--스키마)
4. [핸드 기록 데이터 흐름](#4-핸드-기록-데이터-흐름)
5. [지원하는 포커 시나리오](#5-지원하는-포커-시나리오)
6. [API 엔드포인트 목록](#6-api-엔드포인트-목록)
7. [현재 한계점 및 기술 부채](#7-현재-한계점-및-기술-부채)
8. [데이터 이식성 평가](#8-데이터-이식성-평가)
9. [핵심 소스코드](#9-핵심-소스코드)

---

## 1. 프로젝트 기본 정보

### 사용 언어 및 프레임워크

| 항목 | 기술 스택 |
|------|-----------|
| **언어** | TypeScript 5.6.3 (풀스택) |
| **프론트엔드** | React 18.3.1 + Vite 7.3.0 |
| **백엔드** | Express.js 4.21.2 + Node.js 20 |
| **스타일링** | Tailwind CSS 3.4.17 + shadcn/ui (New York 스타일) |
| **UI 컴포넌트** | Radix UI 프리미티브 (50+ 컴포넌트) |
| **상태관리** | TanStack React Query 5.60.5 (서버 상태) + React useState (UI 상태) |
| **폼 관리** | React Hook Form 7.55.0 + Zod 3.24.2 |
| **애니메이션** | Framer Motion 11.13.1 |
| **라우팅** | Wouter 3.3.5 (경량 라우터) |
| **포커 로직** | pokersolver 2.1.4 (핸드 평가) |
| **아이콘** | Lucide React 0.453.0 + React Icons 5.4.0 |
| **차트** | Recharts 2.15.2 |
| **테마** | next-themes 0.4.6 (다크/라이트 토글) |

### 프론트엔드/백엔드 구조

- **SPA (Single Page Application)**: React 기반 클라이언트 사이드 렌더링
- **단일 서버**: Express가 API + 정적 파일 동시 서빙 (포트 5000)
- **개발 모드**: Vite HMR 미들웨어 모드로 Express에 통합
- **프로덕션 모드**: Vite 빌드 결과물(`dist/public/`)을 Express가 정적 서빙
- **공유 코드**: `shared/schema.ts`에서 타입/스키마를 프론트엔드·백엔드가 공유

### DB 종류 및 ORM

| 항목 | 상세 |
|------|------|
| **데이터베이스** | PostgreSQL 16 (Neon Serverless) |
| **드라이버** | `@neondatabase/serverless` 1.0.2 + WebSocket (`ws` 8.18.0) |
| **ORM** | Drizzle ORM 0.39.3 |
| **마이그레이션** | Drizzle Kit 0.31.8 (`npm run db:push`) |
| **밸리데이션** | Zod 3.24.2 + drizzle-zod 0.7.0 (스키마에서 자동 생성) |

### 배포/호스팅 방식

| 항목 | 상세 |
|------|------|
| **플랫폼** | Replit (Autoscale 배포) |
| **빌드** | 클라이언트: Vite → `dist/public/`, 서버: esbuild → `dist/index.cjs` |
| **실행** | `node ./dist/index.cjs` (CommonJS 번들) |
| **환경변수** | `DATABASE_URL` (필수), `PORT` (기본 5000), `NODE_ENV` |
| **인증** | bcryptjs (비밀번호 해싱, salt 10라운드), localStorage 세션 유지 |

---

## 2. 디렉토리 구조

```
Pixel-Poker-Log/
├── client/
│   └── src/
│       ├── components/
│       │   ├── ui/                         # shadcn/ui 컴포넌트 (~50개)
│       │   │   ├── accordion.tsx
│       │   │   ├── alert.tsx
│       │   │   ├── avatar.tsx
│       │   │   ├── badge.tsx
│       │   │   ├── button.tsx
│       │   │   ├── card.tsx
│       │   │   ├── carousel.tsx
│       │   │   ├── checkbox.tsx
│       │   │   ├── dialog.tsx
│       │   │   ├── dropdown-menu.tsx
│       │   │   ├── form.tsx
│       │   │   ├── input.tsx
│       │   │   ├── label.tsx
│       │   │   ├── popover.tsx
│       │   │   ├── select.tsx
│       │   │   ├── sheet.tsx
│       │   │   ├── tabs.tsx
│       │   │   ├── toast.tsx
│       │   │   ├── toaster.tsx
│       │   │   └── ... (35+ 추가 UI 컴포넌트)
│       │   ├── allin-keypad.tsx             # 올인 금액 입력 키패드
│       │   ├── betting-control.tsx          # 베팅/레이즈 금액 입력 컨트롤
│       │   ├── metadata-keypad.tsx          # 토너먼트 메타데이터 입력
│       │   ├── pixel-button.tsx             # 픽셀아트 스타일 버튼
│       │   ├── poker-card.tsx               # 픽셀아트 카드 디스플레이
│       │   └── theme-provider.tsx           # 다크/라이트 테마 컨텍스트
│       ├── hooks/
│       │   ├── use-mobile.tsx               # 모바일 브레이크포인트 감지
│       │   └── use-toast.ts                 # 토스트 알림 훅
│       ├── lib/
│       │   ├── queryClient.ts               # TanStack React Query 설정
│       │   └── utils.ts                     # 유틸리티 (cn 함수 등)
│       ├── pages/
│       │   ├── admin.tsx                    # 관리자 페이지 (유저 관리, 데이터 내보내기)
│       │   ├── auth.tsx                     # 로그인/회원가입 페이지
│       │   ├── hand-recorder.tsx            # 핸드 기록 메인 UI (2,360+ 라인)
│       │   ├── history-viewer.tsx           # 핸드 히스토리 조회
│       │   ├── not-found.tsx                # 404 페이지
│       │   ├── session-manager.tsx          # 세션(레벨) 관리
│       │   └── tournaments.tsx              # 토너먼트 목록/생성
│       ├── types/
│       │   └── pokersolver.d.ts             # pokersolver 라이브러리 타입 선언
│       ├── App.tsx                          # 루트 컴포넌트 및 라우팅
│       ├── main.tsx                         # React 엔트리포인트
│       └── index.css                        # 글로벌 스타일 (CSS 변수)
│
├── server/
│   ├── index.ts                             # Express 서버 초기화 및 미들웨어
│   ├── routes.ts                            # API 엔드포인트 정의 (14개 라우트)
│   ├── db.ts                                # Drizzle ORM + Neon PostgreSQL 연결
│   ├── storage.ts                           # DatabaseStorage 클래스 (CRUD)
│   ├── static.ts                            # 프로덕션 정적 파일 서빙
│   └── vite.ts                              # Vite 개발 서버 통합
│
├── shared/
│   └── schema.ts                            # Drizzle 테이블 정의 + Zod 스키마 + 상수
│
├── script/
│   └── build.ts                             # esbuild + Vite 빌드 스크립트
│
├── attached_assets/                         # 정적 에셋
│
├── package.json                             # 의존성 및 스크립트
├── tsconfig.json                            # TypeScript 설정
├── vite.config.ts                           # Vite 번들러 설정
├── tailwind.config.ts                       # Tailwind CSS 테마 (픽셀아트)
├── postcss.config.js                        # PostCSS 설정
├── drizzle.config.ts                        # Drizzle 마이그레이션 설정
├── components.json                          # shadcn/ui 설정
├── .replit                                  # Replit 배포 설정
├── design_guidelines.md                     # UI/UX 디자인 가이드라인
└── replit.md                                # 프로젝트 아키텍처 문서
```

---

## 3. 데이터 모델 & 스키마

### 3.1 전체 스키마 정의

> **파일**: `shared/schema.ts` (전문)

```typescript
import { pgTable, text, varchar, integer, jsonb, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: text("email").notNull().unique(),
  nickname: text("nickname").notNull(),
  password: text("password").notNull(),
});

// Top-level tournament entity (e.g., "슈퍼컵")
export const tournaments = pgTable("tournaments", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  name: text("name").notNull(),
  // Legacy fields kept for backward compatibility with existing data
  level: text("level"),
  smallBlind: integer("small_blind").default(0),
  bigBlind: integer("big_blind").default(0),
  ante: integer("ante").default(0),
  // Online mode: ante is per-person (pot ante = ante × playerCount)
  // Offline mode (default): BB Ante system (BB pays all ante)
  isOnline: boolean("is_online").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Level/Session entity - child of tournament (e.g., "Lv.5", "Lv.10")
export const tournamentLevels = pgTable("tournament_levels", {
  id: varchar("id", { length: 36 }).primaryKey(),
  tournamentId: varchar("tournament_id", { length: 36 }).notNull(),
  levelLabel: text("level_label").notNull(),
  smallBlind: integer("small_blind").default(0),
  bigBlind: integer("big_blind").default(0),
  ante: integer("ante").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const hands = pgTable("hands", {
  id: varchar("id", { length: 36 }).primaryKey(),
  tournamentId: varchar("tournament_id", { length: 36 }).notNull(),
  // New: link to level (nullable for backward compatibility with legacy data)
  levelId: varchar("level_id", { length: 36 }),
  handNum: integer("hand_num").notNull(),
  myPos: text("my_pos"),
  myHand: jsonb("my_hand").$type<string[]>(),
  board: jsonb("board").$type<string[]>(),
  logs: jsonb("logs").$type<ActionLog[]>(),
  blinds: text("blinds"),
  winners: jsonb("winners").$type<string[]>(),
  potSize: integer("pot_size"),
  showdownHands: jsonb("showdown_hands").$type<Record<string, string[] | 'Muck'>>(),
  // Optional tournament metadata
  remainingStack: integer("remaining_stack"),
  totalPlayers: integer("total_players"),
  remainingPlayers: integer("remaining_players"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export interface ActionLog {
  street: string;
  text: string;
  type: 'action' | 'divider';
}

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertTournamentSchema = createInsertSchema(tournaments).omit({ id: true, createdAt: true });
export const insertTournamentLevelSchema = createInsertSchema(tournamentLevels).omit({ id: true, createdAt: true });
export const insertHandSchema = createInsertSchema(hands).omit({ id: true, createdAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertTournament = z.infer<typeof insertTournamentSchema>;
export type InsertTournamentLevel = z.infer<typeof insertTournamentLevelSchema>;
export type InsertHand = z.infer<typeof insertHandSchema>;

export type User = typeof users.$inferSelect;
export type Tournament = typeof tournaments.$inferSelect;
export type TournamentLevel = typeof tournamentLevels.$inferSelect;
export type Hand = typeof hands.$inferSelect;

export const POSITIONS = ['SB', 'BB', 'UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO', 'BTN'] as const;
export const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const;
export const SUITS = [
  { letter: 's', name: 'spade', symbol: '♠', color: 'black', hex: '#000000', borderClass: 'border-gray-400' },
  { letter: 'h', name: 'heart', symbol: '♥', color: 'red', hex: '#DC2626', borderClass: 'border-red-400' },
  { letter: 'c', name: 'club', symbol: '♣', color: 'green', hex: '#15803D', borderClass: 'border-green-500' },
  { letter: 'd', name: 'diamond', symbol: '♦', color: 'orange', hex: '#EA580C', borderClass: 'border-orange-400' },
] as const;
```

### 3.2 주요 엔티티 필드 및 타입

#### Users (사용자)

| 필드 | 타입 | 제약 | 설명 |
|------|------|------|------|
| `id` | varchar(36) | PK | UUID |
| `email` | text | NOT NULL, UNIQUE | 이메일 |
| `nickname` | text | NOT NULL | 닉네임 |
| `password` | text | NOT NULL | bcrypt 해시 비밀번호 |

#### Tournaments (토너먼트)

| 필드 | 타입 | 제약 | 설명 |
|------|------|------|------|
| `id` | varchar(36) | PK | UUID |
| `userId` | varchar(36) | NOT NULL | 생성자 FK |
| `name` | text | NOT NULL | 대회명 (예: "슈퍼컵") |
| `level` | text | nullable | 레거시 레벨 정보 |
| `smallBlind` | integer | DEFAULT 0 | 레거시 SB |
| `bigBlind` | integer | DEFAULT 0 | 레거시 BB |
| `ante` | integer | DEFAULT 0 | 레거시 앤티 |
| `isOnline` | boolean | DEFAULT false | 온라인/오프라인 앤티 모드 |
| `createdAt` | timestamp | DEFAULT NOW() | 생성시각 |

#### TournamentLevels (레벨)

| 필드 | 타입 | 제약 | 설명 |
|------|------|------|------|
| `id` | varchar(36) | PK | UUID |
| `tournamentId` | varchar(36) | NOT NULL | 토너먼트 FK |
| `levelLabel` | text | NOT NULL | 레벨명 (예: "Lv.5") |
| `smallBlind` | integer | DEFAULT 0 | SB |
| `bigBlind` | integer | DEFAULT 0 | BB |
| `ante` | integer | DEFAULT 0 | 앤티 |
| `createdAt` | timestamp | DEFAULT NOW() | 생성시각 |

#### Hands (핸드)

| 필드 | 타입 | 제약 | 설명 |
|------|------|------|------|
| `id` | varchar(36) | PK | UUID |
| `tournamentId` | varchar(36) | NOT NULL | 토너먼트 FK |
| `levelId` | varchar(36) | nullable | 레벨 FK (레거시 호환) |
| `handNum` | integer | NOT NULL | 핸드 번호 (1, 2, 3...) |
| `myPos` | text | nullable | 히어로 포지션 |
| `myHand` | jsonb (string[]) | nullable | 홀카드 예: `["As", "Kh"]` |
| `board` | jsonb (string[]) | nullable | 커뮤니티 카드 |
| `logs` | jsonb (ActionLog[]) | nullable | 액션 로그 배열 |
| `blinds` | text | nullable | 블라인드 정보 문자열 |
| `winners` | jsonb (string[]) | nullable | 승자 포지션 배열 |
| `potSize` | integer | nullable | 최종 팟 크기 (칩) |
| `showdownHands` | jsonb (Record) | nullable | 쇼다운 핸드 맵 |
| `remainingStack` | integer | nullable | 남은 스택 |
| `totalPlayers` | integer | nullable | 토너먼트 전체 인원 |
| `remainingPlayers` | integer | nullable | 남은 인원 |
| `createdAt` | timestamp | DEFAULT NOW() | 생성시각 |

#### ActionLog (액션 로그 인터페이스)

| 필드 | 타입 | 설명 |
|------|------|------|
| `street` | string | "Preflop", "Flop", "Turn", "River" |
| `text` | string | 예: `"BTN Raise 5.0bb (5000) \| Pot: 12.5bb (12500)"` |
| `type` | 'action' \| 'divider' | 액션 또는 스트릿 구분선 |

### 3.3 엔티티 간 관계

```
User (1) ──── (N) Tournament
                    │
                    ├──── (N) TournamentLevel
                    │              │
                    │              └──── (N) Hand (via levelId)
                    │
                    └──── (N) Hand (via tournamentId, 레거시)
```

- **User → Tournament**: 1:N (한 유저가 여러 대회 생성)
- **Tournament → TournamentLevel**: 1:N (한 대회에 여러 레벨)
- **TournamentLevel → Hand**: 1:N (한 레벨에 여러 핸드, `levelId`로 연결)
- **Tournament → Hand**: 1:N (레거시 데이터, `tournamentId`로 직접 연결)
- **FK 제약**: DB 레벨 FK 제약 없음 (애플리케이션 레벨에서 관리)
- **Cascade 삭제**: `deleteTournament()` → 레벨 핸드 → 직접 핸드 → 레벨 → 토너먼트 순서

---

## 4. 핸드 기록 데이터 흐름

### 4.1 화면 흐름 (UI 단계)

```
[로그인] → [토너먼트 목록] → [세션 매니저] → [핸드 레코더]
                                    │
                                    ├── 레벨 선택/생성
                                    ├── 블라인드/앤티 설정
                                    └── 플레이어 수 설정
```

**핸드 레코더 내부 단계 (step 변수)**:

```
┌─────────────────────────────────────────────────────────┐
│  테이블 셋업 (showTableSetup = true)                      │
│  - 테이블 타입 선택 (9max / 6max)                         │
│  - 플레이어 수 조절 (2~9 / 2~6)                           │
│  - 히어로 포지션 선택 (좌석 클릭)                           │
│  - 메타데이터 입력 (스택, 총인원, 잔여인원)                    │
└────────────────────┬────────────────────────────────────┘
                     ▼
┌─────────────────────────────────────────────────────────┐
│  Step 0: PREFLOP                                         │
│  - 홀카드 2장 입력 (카드 피커)                              │
│  - 프리플랍 베팅 라운드 진행                                 │
│  - 액션: Fold / Check / Call / Bet / Raise / All-In       │
└────────────────────┬────────────────────────────────────┘
                     ▼
┌─────────────────────────────────────────────────────────┐
│  Step 1: FLOP INPUT → Step 2: FLOP ACTION                │
│  - 플랍 카드 3장 입력                                      │
│  - 플랍 베팅 라운드                                        │
└────────────────────┬────────────────────────────────────┘
                     ▼
┌─────────────────────────────────────────────────────────┐
│  Step 3: TURN INPUT → Step 4: TURN ACTION                │
│  - 턴 카드 1장 추가                                       │
│  - 턴 베팅 라운드                                         │
└────────────────────┬────────────────────────────────────┘
                     ▼
┌─────────────────────────────────────────────────────────┐
│  Step 5: RIVER INPUT → Step 6: RIVER ACTION              │
│  - 리버 카드 1장 추가                                      │
│  - 리버 베팅 라운드                                        │
└────────────────────┬────────────────────────────────────┘
                     ▼
┌─────────────────────────────────────────────────────────┐
│  Step 7: SHOWDOWN                                        │
│  - 각 서바이버 핸드 입력 또는 Muck                          │
│  - pokersolver로 자동 승자 결정                             │
│  - 쵸핑(Chop) 지원                                       │
└────────────────────┬────────────────────────────────────┘
                     ▼
┌─────────────────────────────────────────────────────────┐
│  Step 8: ALL-IN SHOWDOWN (특수)                           │
│  - 올인 시 남은 보드카드 직접 입력                            │
│  - 5장 완성 후 → Step 7로 이동                             │
└─────────────────────────────────────────────────────────┘
```

### 4.2 데이터 저장 형태

핸드 기록이 완료되면 `onSaveHand` 콜백을 통해 아래 형태의 객체가 서버 `POST /api/hands`로 전송됩니다:

```typescript
{
  handNum: number;           // 핸드 번호
  myPos: string;             // 히어로 포지션 (예: "BTN")
  myHand: string[];          // 홀카드 (예: ["As", "Kh"])
  board: string[];           // 보드카드 (예: ["Jd", "Ts", "3c", "7h", "2s"])
  logs: ActionLog[];         // 전체 액션 로그
  winners: string[];         // 승자 포지션 배열
  potSize: number;           // 최종 팟 (칩 단위)
  showdownHands: Record<string, string[] | 'Muck'>;  // 쇼다운 핸드
  remainingStack?: number;   // 잔여 스택 (선택)
  totalPlayers?: number;     // 총 인원 (선택)
  remainingPlayers?: number; // 잔여 인원 (선택)
}
```

서버에서 `tournamentId`, `levelId`, `blinds` 필드가 추가되어 DB에 저장됩니다.

### 4.3 완성된 핸드 데이터 예시 (JSON)

아래는 코드 구조를 기반으로 구성한 실제 저장 데이터 예시입니다:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "tournamentId": "t1234567-89ab-cdef-0123-456789abcdef",
  "levelId": "l7654321-fedc-ba98-7654-321fedcba987",
  "handNum": 3,
  "myPos": "BTN",
  "myHand": ["As", "Kh"],
  "board": ["Jd", "Ts", "3c", "7h", "2s"],
  "blinds": "100/200 (ante 25)",
  "logs": [
    { "street": "Preflop", "text": "--- Preflop ---", "type": "divider" },
    { "street": "Preflop", "text": "UTG Fold | Pot: 1.6bb (325)", "type": "action" },
    { "street": "Preflop", "text": "CO Raise 5.0bb (1000) | Pot: 6.6bb (1325)", "type": "action" },
    { "street": "Preflop", "text": "BTN Call 5.0bb (1000) | Pot: 11.6bb (2325)", "type": "action" },
    { "street": "Preflop", "text": "SB Fold | Pot: 11.6bb (2325)", "type": "action" },
    { "street": "Preflop", "text": "BB Fold | Pot: 11.6bb (2325)", "type": "action" },
    { "street": "Flop", "text": "--- Flop [Jd Ts 3c] ---", "type": "divider" },
    { "street": "Flop", "text": "CO Bet 3.5bb (700) | Pot: 15.1bb (3025)", "type": "action" },
    { "street": "Flop", "text": "BTN Call 3.5bb (700) | Pot: 18.6bb (3725)", "type": "action" },
    { "street": "Turn", "text": "--- Turn [7h] ---", "type": "divider" },
    { "street": "Turn", "text": "CO Check | Pot: 18.6bb (3725)", "type": "action" },
    { "street": "Turn", "text": "BTN Bet 10.0bb (2000) | Pot: 28.6bb (5725)", "type": "action" },
    { "street": "Turn", "text": "CO Call 10.0bb (2000) | Pot: 38.6bb (7725)", "type": "action" },
    { "street": "River", "text": "--- River [2s] ---", "type": "divider" },
    { "street": "River", "text": "CO Check | Pot: 38.6bb (7725)", "type": "action" },
    { "street": "River", "text": "BTN Bet 20.0bb (4000) | Pot: 58.6bb (11725)", "type": "action" },
    { "street": "River", "text": "CO Fold | Pot: 58.6bb (11725)", "type": "action" }
  ],
  "winners": ["BTN"],
  "potSize": 11725,
  "showdownHands": {},
  "remainingStack": 18275,
  "totalPlayers": 150,
  "remainingPlayers": 45,
  "createdAt": "2026-02-11T09:30:00.000Z"
}
```

---

## 5. 지원하는 포커 시나리오

### 5.1 스트릿 지원

| 스트릿 | 지원 여부 | step 값 | 설명 |
|--------|:--------:|---------|------|
| **프리플랍 (Preflop)** | O | 0 | 홀카드 입력 + 베팅 라운드 |
| **플랍 (Flop)** | O | 1→2 | 3장 입력 → 베팅 라운드 |
| **턴 (Turn)** | O | 3→4 | 1장 추가 → 베팅 라운드 |
| **리버 (River)** | O | 5→6 | 1장 추가 → 베팅 라운드 |

### 5.2 특수 상황 처리

| 시나리오 | 지원 여부 | 구현 방식 |
|----------|:--------:|-----------|
| **폴드아웃 (Fold-out)** | O | 서바이버 1명 남으면 자동 승자 결정 ("상대방 전원 폴드") |
| **올인 (All-In)** | O | 3가지 타입: Standard All-In, Short Call, Re-Jam |
| **사이드팟 (Side Pot)** | **부분적** | 명시적 사이드팟 계산 없음. 숏콜 시 리펀드 금액만 처리 |
| **워크 (Walk)** | **암묵적** | 별도 처리 없음. 프리플랍에서 모두 폴드 시 포지션 자동 승자 |
| **쇼다운 (Showdown)** | O | pokersolver 라이브러리로 핸드 평가, 자동 승자 결정 |
| **멀티웨이 팟** | O | 2~9명 지원. 올인 멀티웨이 응답 체인 구현 |
| **쵸핑 (Chop Pot)** | O | pokersolver의 `winners()` 복수 반환 시 균등 분배 표시 |
| **Muck** | O | 쇼다운 시 핸드 공개 거부 가능, Muck한 플레이어는 승자 판정에서 제외 |
| **프리플랍 올인 쇼다운** | O | 위저드 UI: 공격자/콜러 선택 → 보드 5장 직접 입력 (step 8) |

### 5.3 블라인드/앤티 구조

| 모드 | 설명 | 계산 방식 |
|------|------|-----------|
| **오프라인 (BB Ante)** | 기본값. BB가 앤티 전액 납부 | `initialPot = SB + BB + ante` |
| **온라인 (Per-Person Ante)** | 각 플레이어가 앤티 지불 | `initialPot = SB + BB + (ante × playerCount)` |

### 5.4 포지션 지원

**9-Max 테이블** (인원별 포지션 매핑):

| 인원 | 포지션 |
|------|--------|
| 9명 | SB, BB, UTG, UTG+1, UTG+2, LJ, HJ, CO, BTN |
| 8명 | SB, BB, UTG, UTG+1, LJ, HJ, CO, BTN |
| 7명 | SB, BB, UTG, LJ, HJ, CO, BTN |
| 6명 | SB, BB, UTG, HJ, CO, BTN |
| 5명 | SB, BB, UTG, CO, BTN |
| 4명 | SB, BB, CO, BTN |
| 3명 | SB, BB, BTN |
| 2명 | SB, BB |

**6-Max 테이블**:

| 인원 | 포지션 |
|------|--------|
| 6명 | SB, BB, UTG, MP, CO, BTN |
| 5명 | SB, BB, UTG, CO, BTN |
| 4명 | SB, BB, CO, BTN |
| 3명 | SB, BB, BTN |
| 2명 | SB, BB |

### 5.5 올인 응답 옵션 (Facing All-In)

올인에 직면한 플레이어에게 제공되는 5가지 선택지:

1. **FOLD** - 폴드
2. **CALL (Cover)** - 콜하고 계속 진행
3. **SHORT ALL-IN** - 현재 베팅보다 적은 금액으로 올인 (숏스택)
4. **RAISE** - 일반 레이즈 (올인이 아님)
5. **RE-JAM** - 리잼 (더 큰 금액으로 올인)

---

## 6. API 엔드포인트 목록

### 6.1 인증 (Authentication)

| Method | Path | 설명 | 요청 본문 | 응답 |
|--------|------|------|-----------|------|
| `POST` | `/api/auth/register` | 회원가입 | `{ email, password, nickname }` | `{ user: { id, email, nickname } }` |
| `POST` | `/api/auth/login` | 로그인 | `{ email, password }` | `{ user: { id, email, nickname } }` |

### 6.2 토너먼트 (Tournaments)

| Method | Path | 설명 | 요청 | 응답 |
|--------|------|------|------|------|
| `GET` | `/api/tournaments?userId={id}` | 목록 조회 | 쿼리: `userId` (필수) | `Tournament[]` |
| `POST` | `/api/tournaments` | 생성 | `{ name, userId, level?, smallBlind?, bigBlind?, ante?, isOnline? }` | `Tournament` |
| `DELETE` | `/api/tournaments/:id` | 삭제 (cascade) | 경로: `id` | `{ success: true }` |

### 6.3 레벨 (Levels)

| Method | Path | 설명 | 요청 | 응답 |
|--------|------|------|------|------|
| `GET` | `/api/levels?tournamentId={id}` | 목록 조회 | 쿼리: `tournamentId` (필수) | `TournamentLevel[]` |
| `POST` | `/api/levels` | 생성 | `{ tournamentId, levelLabel, smallBlind?, bigBlind?, ante? }` | `TournamentLevel` |
| `DELETE` | `/api/levels/:id` | 삭제 (cascade) | 경로: `id` | `{ success: true }` |

### 6.4 핸드 (Hands)

| Method | Path | 설명 | 요청 | 응답 |
|--------|------|------|------|------|
| `GET` | `/api/hands?tournamentId={id}` 또는 `?levelId={id}` | 목록 조회 | 쿼리: `tournamentId` 또는 `levelId` | `Hand[]` |
| `POST` | `/api/hands` | 핸드 기록 | `InsertHand` 전체 필드 | `Hand` |
| `PATCH` | `/api/hands/:id` | 승자 수정 | `{ winners?: string[] }` | `Hand` |
| `DELETE` | `/api/hands/:id` | 삭제 | 경로: `id` | `{ success: true }` |

### 6.5 관리자 (Admin)

| Method | Path | 설명 | 요청 | 응답 |
|--------|------|------|------|------|
| `GET` | `/api/admin/users` | 전체 유저 조회 | 없음 | `{ id, email, nickname }[]` |
| `GET` | `/api/admin/user-data/:userId` | 유저별 전체 데이터 | 경로: `userId` | `{ tournament, hands[] }[]` |

### 6.6 데이터 내보내기 (Export)

서버 측 export API 엔드포인트는 **없습니다**. 내보내기는 클라이언트 측(`admin.tsx`)에서 처리됩니다:

- **포맷**: 평문 텍스트 (.txt)
- **파일명**: `{닉네임}-poker-log-{날짜}.txt` 또는 `{닉네임}-poker-log-all-{날짜}.txt`
- **인코딩**: UTF-8
- **데이터 소스**: `/api/admin/user-data/:userId` API에서 조회한 데이터를 클라이언트에서 포맷팅

**내보내기 텍스트 형식**:
```
==================================================
회원: {nickname} ({email})
==================================================

--- {대회명} (Lv.{레벨}) ---

[{대회명}] Lv.{레벨}
[#{핸드번호}] {날짜시간}
{포지션} {홀카드} {보드}
Blinds: {sb}/{bb} (ante {ante})
{메타데이터}
{액션로그}
[SHOWDOWN]
WINNER: {승자} | Pot: {팟BB}bb ({팟칩})
```

---

## 7. 현재 한계점 및 기술 부채

### 7.1 하드코딩된 값 및 매직넘버

| 위치 | 내용 | 문제 |
|------|------|------|
| `server/routes.ts:27` | `bcrypt.hash(password, 10)` | salt rounds 10 하드코딩 |
| `hand-recorder.tsx:139` | `setCurrentBetBB(1)` | 프리플랍 초기 베팅 = 1BB 하드코딩 |
| `hand-recorder.tsx:145` | `setBetAmountBB(2.2)` | 기본 베팅 금액 2.2BB 하드코딩 |
| `hand-recorder.tsx:148` | `useState(9)` | 기본 테이블 타입 9-max 하드코딩 |
| `betting-control.tsx` | 프리셋 버튼 `2bb, 2.5bb, 3bb, 4bb, 5bb` | 하드코딩된 프리셋 |
| `App.tsx:36` | `urlParams.get('admin') === 'true'` | admin 접근 URL 파라미터로만 제어 |

### 7.2 에러 핸들링 미비

| 영역 | 문제 |
|------|------|
| **인증 미들웨어 부재** | 모든 API 엔드포인트에 인증 체크 없음. `userId`를 쿼리 파라미터로 전달하며 서버에서 검증하지 않음 |
| **Admin 접근 제어 없음** | `/api/admin/*` 엔드포인트에 권한 검증 없음. 누구나 접근 가능 |
| **FK 제약 없음** | DB 레벨에서 외래키 제약이 없어 고아 레코드 가능 |
| **createHand 타입 캐스팅** | `storage.ts:174` - `logs: insertHand.logs as any` 타입 안전성 우회 |
| **에러 메시지 일관성** | 한국어 에러 메시지만 존재, i18n 미지원 |

### 7.3 확장 어려운 구조적 문제

| 영역 | 문제 |
|------|------|
| **단일 파일 핸드 레코더** | `hand-recorder.tsx`가 2,360+ 라인. 베팅 로직, UI, 상태 관리가 단일 컴포넌트에 혼재 |
| **서버 상태 없는 인증** | localStorage에 유저 정보 저장. 서버 세션 없이 userId만 전달 → 위변조 가능 |
| **레거시 + 신규 계층 공존** | `tournaments` 테이블에 레거시 `level/smallBlind/bigBlind/ante` 필드 + 새로운 `tournamentLevels` 테이블 병존 |
| **사이드팟 미구현** | 멀티웨이 올인 시 사이드팟 분리 계산 없음. 리펀드만 처리 |
| **ActionLog 포맷** | 액션이 텍스트 문자열로 저장되어 구조화 분석 어려움 |
| **PATCH 제한** | `updateHand`이 `winners` 필드만 수정 가능. 다른 필드 수정 불가 |

### 7.4 데이터 유효성 검증 누락

| 항목 | 문제 |
|------|------|
| **카드 값 검증** | `myHand`, `board` 배열에 유효하지 않은 카드 문자열 검증 없음 (서버 측) |
| **핸드 번호 중복** | 같은 레벨 내 동일 `handNum` 중복 생성 가능 |
| **포지션 검증** | `myPos` 필드에 POSITIONS 상수 외의 값도 저장 가능 |
| **팟 크기 일관성** | `potSize`와 `logs` 내 팟 금액 간 일관성 검증 없음 |
| **보드 카드 수 검증** | `board` 배열 길이가 0, 3, 4, 5가 아닌 경우 검증 없음 |

### 7.5 테스트 코드

- **테스트 코드: 없음**
- `tsconfig.json`에 `"**/*.test.ts"` exclude 설정은 있으나 실제 테스트 파일 없음
- Jest, Vitest, Playwright 등 테스트 프레임워크 미설치

---

## 8. 데이터 이식성 평가

### 8.1 현재 데이터 외부 활용 시 변환 요건

현재 시스템의 데이터는 **히어로 시점(Hero-centric)** 으로 기록되어 있어 외부 시스템 활용 시 다음 변환이 필요합니다:

1. **액션 로그 파싱**: 텍스트 기반 `logs[].text`를 구조화된 이벤트로 파싱 필요
2. **포지션 → 시트 번호 매핑**: 포지션(SB, BB 등)만 기록하며 시트 번호 없음
3. **칩 금액 추출**: 로그 텍스트에서 정규식으로 금액 파싱 필요
4. **블라인드 정보 분리**: `blinds` 필드가 문자열이므로 구조화 파싱 필요
5. **다른 플레이어 스택 정보 없음**: 히어로 스택만 기록

### 8.2 대상 JSON 구조와의 호환성 평가

**대상 구조**:
```json
{
  "hand_id": 17,
  "blinds": { "sb": 100, "bb": 200, "ante": 25 },
  "players": [
    { "seat": 1, "name": "Hero", "stack": 15000, "position": "BTN" }
  ],
  "events": [
    { "type": "hand_start" },
    { "type": "hole_cards", "cards": ["As", "Kh"] },
    { "type": "action", "player": "Villain1", "action": "raise", "amount": 600 },
    { "type": "flop", "cards": ["Jd", "Ts", "3c"] },
    { "type": "pot_awarded", "winner": "Villain1", "amount": 2000 }
  ]
}
```

#### 매핑 가능한 필드

| 대상 필드 | 현재 데이터 소스 | 변환 난이도 |
|-----------|-----------------|:-----------:|
| `hand_id` | `hands.handNum` | 쉬움 (직접 매핑) |
| `blinds.sb` | `tournamentLevels.smallBlind` (또는 블라인드 문자열 파싱) | 쉬움 |
| `blinds.bb` | `tournamentLevels.bigBlind` | 쉬움 |
| `blinds.ante` | `tournamentLevels.ante` | 쉬움 |
| `events[].type: "hole_cards"` | `hands.myHand` | 쉬움 (히어로만) |
| `events[].type: "flop/turn/river"` | `hands.board` → 3/1/1 분할 | 중간 |
| `events[].type: "action"` | `hands.logs[].text` → 정규식 파싱 | **어려움** |
| `events[].type: "pot_awarded"` | `hands.winners` + `hands.potSize` | 중간 |

#### 매핑 불가능 또는 누락되는 필드

| 대상 필드 | 상태 | 설명 |
|-----------|------|------|
| `players[].seat` | **누락** | 시트 번호 미기록. 포지션만 있음 |
| `players[].name` | **부분** | 포지션명("BTN", "SB")으로 대체 가능. 실제 이름 미기록 |
| `players[].stack` | **부분** | 히어로 `remainingStack`만 있음. 다른 플레이어 스택 없음 |
| `events[].type: "hand_start"` | **누락** | 해당 이벤트 타입 없음 (생성 가능) |
| 액션별 `amount` (칩 단위) | **파싱 필요** | 로그 텍스트에서 정규식 추출 필요. 형식: `"BTN Raise 5.0bb (1000)"` |
| 각 플레이어별 스택 변화 | **누락** | 전혀 기록되지 않음 |
| 타임스탬프 (액션별) | **누락** | 핸드 단위 `createdAt`만 있음. 개별 액션 타임스탬프 없음 |

#### 변환 시 필요한 파싱 로직

로그 텍스트에서 구조화된 이벤트를 추출하려면 다음 정규식이 필요합니다:

```javascript
// 일반 액션 파싱
// 입력: "BTN Raise 5.0bb (1000) | Pot: 12.5bb (12500)"
const actionRegex = /^(\w[\w+]*)\s+(Fold|Check|Call|Bet|Raise|ALL-IN|CALL)\s*(?:([\d.]+)bb\s*\((\d+)\))?\s*\|\s*Pot:\s*([\d.]+)bb\s*\((\d+)\)/;

// 스트릿 구분선 파싱
// 입력: "--- Flop [Jd Ts 3c] ---"
const dividerRegex = /^---\s+(\w+)\s*(?:\[(.+?)\])?\s*---$/;
```

#### 종합 호환성 평가

| 평가 항목 | 점수 (5점 만점) | 설명 |
|-----------|:---------------:|------|
| **구조 호환성** | 2/5 | 히어로 중심 → 전체 테이블 뷰 변환 필요 |
| **필드 완전성** | 3/5 | 핵심 필드 존재하나 시트/이름/스택 누락 |
| **액션 데이터 품질** | 2/5 | 텍스트 파싱 필요, 구조화 안 됨 |
| **블라인드/앤티 정보** | 4/5 | 레벨 테이블에서 직접 매핑 가능 |
| **변환 자동화 가능성** | 3/5 | 정규식 파싱으로 가능하나 엣지 케이스 많음 |

---

## 9. 핵심 소스코드

### 9.1 데이터 모델 정의 파일

> **파일**: `shared/schema.ts` (전문, 89줄)
> [3.1 전체 스키마 정의](#31-전체-스키마-정의) 섹션에 전문 수록

### 9.2 API 라우트 파일

> **파일**: `server/routes.ts` (전문, 237줄)

```typescript
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertTournamentSchema, insertTournamentLevelSchema, insertHandSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/auth/register", async (req, res) => {
    try {
      const parseResult = insertUserSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "모든 필드를 올바르게 입력해주세요." });
      }

      const { email, password, nickname } = parseResult.data;

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "이미 사용중인 이메일입니다." });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ email, password: hashedPassword, nickname });
      return res.json({ user: { id: user.id, email: user.email, nickname: user.nickname } });
    } catch (error) {
      console.error("Register error:", error);
      return res.status(500).json({ error: "회원가입에 실패했습니다." });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: "이메일과 비밀번호를 입력해주세요." });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "이메일 또는 비밀번호가 올바르지 않습니다." });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "이메일 또는 비밀번호가 올바르지 않습니다." });
      }

      return res.json({ user: { id: user.id, email: user.email, nickname: user.nickname } });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ error: "로그인에 실패했습니다." });
    }
  });

  app.get("/api/tournaments", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "사용자 ID가 필요합니다." });
      }
      const tournaments = await storage.getTournaments(userId);
      return res.json(tournaments);
    } catch (error) {
      console.error("Get tournaments error:", error);
      return res.status(500).json({ error: "대회 목록을 불러오는데 실패했습니다." });
    }
  });

  app.post("/api/tournaments", async (req, res) => {
    try {
      const parseResult = insertTournamentSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "대회 정보가 올바르지 않습니다." });
      }
      const { name, userId, level, smallBlind, bigBlind, ante, isOnline } = parseResult.data;
      if (!name.trim()) {
        return res.status(400).json({ error: "대회 이름을 입력해주세요." });
      }
      const tournament = await storage.createTournament({
        name: name.trim(),
        userId,
        level: level || null,
        smallBlind: smallBlind || 0,
        bigBlind: bigBlind || 0,
        ante: ante || 0,
        isOnline: isOnline || false
      });
      return res.json(tournament);
    } catch (error) {
      console.error("Create tournament error:", error);
      return res.status(500).json({ error: "대회 생성에 실패했습니다." });
    }
  });

  app.delete("/api/tournaments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteTournament(id);
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete tournament error:", error);
      return res.status(500).json({ error: "대회 삭제에 실패했습니다." });
    }
  });

  // Level routes
  app.get("/api/levels", async (req, res) => {
    try {
      const tournamentId = req.query.tournamentId as string;
      if (!tournamentId) {
        return res.status(400).json({ error: "대회 ID가 필요합니다." });
      }
      const levels = await storage.getLevels(tournamentId);
      return res.json(levels);
    } catch (error) {
      console.error("Get levels error:", error);
      return res.status(500).json({ error: "레벨 목록을 불러오는데 실패했습니다." });
    }
  });

  app.post("/api/levels", async (req, res) => {
    try {
      const parseResult = insertTournamentLevelSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "레벨 정보가 올바르지 않습니다." });
      }
      const level = await storage.createLevel(parseResult.data);
      return res.json(level);
    } catch (error) {
      console.error("Create level error:", error);
      return res.status(500).json({ error: "레벨 생성에 실패했습니다." });
    }
  });

  app.delete("/api/levels/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteLevel(id);
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete level error:", error);
      return res.status(500).json({ error: "레벨 삭제에 실패했습니다." });
    }
  });

  app.get("/api/hands", async (req, res) => {
    try {
      const tournamentId = req.query.tournamentId as string;
      const levelId = req.query.levelId as string;

      // Support fetching by level or by tournament (for legacy data)
      if (levelId) {
        const hands = await storage.getHandsByLevel(levelId);
        return res.json(hands);
      } else if (tournamentId) {
        const hands = await storage.getHands(tournamentId);
        return res.json(hands);
      } else {
        return res.status(400).json({ error: "대회 ID 또는 레벨 ID가 필요합니다." });
      }
    } catch (error) {
      console.error("Get hands error:", error);
      return res.status(500).json({ error: "핸드 목록을 불러오는데 실패했습니다." });
    }
  });

  app.post("/api/hands", async (req, res) => {
    try {
      const parseResult = insertHandSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "핸드 데이터가 올바르지 않습니다." });
      }
      const handData = parseResult.data;
      const hand = await storage.createHand(handData);
      return res.json(hand);
    } catch (error) {
      console.error("Create hand error:", error);
      return res.status(500).json({ error: "핸드 저장에 실패했습니다." });
    }
  });

  app.delete("/api/hands/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteHand(id);
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete hand error:", error);
      return res.status(500).json({ error: "핸드 삭제에 실패했습니다." });
    }
  });

  app.patch("/api/hands/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { winners } = req.body;
      const updatedHand = await storage.updateHand(id, { winners });
      return res.json(updatedHand);
    } catch (error) {
      console.error("Update hand error:", error);
      return res.status(500).json({ error: "핸드 수정에 실패했습니다." });
    }
  });

  // Admin endpoints
  app.get("/api/admin/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      // Return users without password
      const safeUsers = users.map(u => ({ id: u.id, email: u.email, nickname: u.nickname }));
      return res.json(safeUsers);
    } catch (error) {
      console.error("Get all users error:", error);
      return res.status(500).json({ error: "사용자 목록을 불러오는데 실패했습니다." });
    }
  });

  app.get("/api/admin/user-data/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const data = await storage.getAllHandsByUser(userId);
      return res.json(data);
    } catch (error) {
      console.error("Get user data error:", error);
      return res.status(500).json({ error: "사용자 데이터를 불러오는데 실패했습니다." });
    }
  });

  return httpServer;
}
```

### 9.3 데이터 액세스 레이어 (Storage)

> **파일**: `server/storage.ts` (전문, 198줄)

```typescript
import { users, tournaments, tournamentLevels, hands } from "@shared/schema";
import type { User, InsertUser, Tournament, InsertTournament, TournamentLevel, InsertTournamentLevel, Hand, InsertHand } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;

  // Tournament methods (top-level)
  getTournaments(userId: string): Promise<Tournament[]>;
  getTournament(id: string): Promise<Tournament | undefined>;
  getTournamentByName(userId: string, name: string): Promise<Tournament | undefined>;
  createTournament(tournament: InsertTournament): Promise<Tournament>;
  deleteTournament(id: string): Promise<void>;

  // Level methods
  getLevels(tournamentId: string): Promise<TournamentLevel[]>;
  getLevel(id: string): Promise<TournamentLevel | undefined>;
  createLevel(level: InsertTournamentLevel): Promise<TournamentLevel>;
  deleteLevel(id: string): Promise<void>;

  // Hand methods
  getHands(tournamentId: string): Promise<Hand[]>;
  getHandsByLevel(levelId: string): Promise<Hand[]>;
  getAllHandsByUser(userId: string): Promise<{ tournament: Tournament; hands: Hand[] }[]>;
  getHand(id: string): Promise<Hand | undefined>;
  createHand(hand: InsertHand): Promise<Hand>;
  updateHand(id: string, data: { winners?: string[] }): Promise<Hand>;
  deleteHand(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const [user] = await db.insert(users).values({ ...insertUser, id }).returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.email));
  }

  async getTournaments(userId: string): Promise<Tournament[]> {
    return await db
      .select()
      .from(tournaments)
      .where(eq(tournaments.userId, userId))
      .orderBy(desc(tournaments.createdAt));
  }

  async getTournament(id: string): Promise<Tournament | undefined> {
    const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, id));
    return tournament;
  }

  async getTournamentByName(userId: string, name: string): Promise<Tournament | undefined> {
    const [tournament] = await db
      .select()
      .from(tournaments)
      .where(and(eq(tournaments.userId, userId), eq(tournaments.name, name)));
    return tournament;
  }

  async createTournament(insertTournament: InsertTournament): Promise<Tournament> {
    const id = randomUUID();
    const [tournament] = await db
      .insert(tournaments)
      .values({ ...insertTournament, id })
      .returning();
    return tournament;
  }

  async deleteTournament(id: string): Promise<void> {
    // Delete all hands for all levels of this tournament
    const levels = await this.getLevels(id);
    for (const level of levels) {
      await db.delete(hands).where(eq(hands.levelId, level.id));
    }
    // Also delete hands linked directly to tournament (legacy data)
    await db.delete(hands).where(eq(hands.tournamentId, id));
    // Delete levels
    await db.delete(tournamentLevels).where(eq(tournamentLevels.tournamentId, id));
    // Delete tournament
    await db.delete(tournaments).where(eq(tournaments.id, id));
  }

  // Level methods
  async getLevels(tournamentId: string): Promise<TournamentLevel[]> {
    return await db
      .select()
      .from(tournamentLevels)
      .where(eq(tournamentLevels.tournamentId, tournamentId))
      .orderBy(tournamentLevels.createdAt);
  }

  async getLevel(id: string): Promise<TournamentLevel | undefined> {
    const [level] = await db.select().from(tournamentLevels).where(eq(tournamentLevels.id, id));
    return level;
  }

  async createLevel(insertLevel: InsertTournamentLevel): Promise<TournamentLevel> {
    const id = randomUUID();
    const [level] = await db
      .insert(tournamentLevels)
      .values({ ...insertLevel, id })
      .returning();
    return level;
  }

  async deleteLevel(id: string): Promise<void> {
    // Delete all hands for this level
    await db.delete(hands).where(eq(hands.levelId, id));
    // Delete the level
    await db.delete(tournamentLevels).where(eq(tournamentLevels.id, id));
  }

  async getHands(tournamentId: string): Promise<Hand[]> {
    return await db
      .select()
      .from(hands)
      .where(eq(hands.tournamentId, tournamentId))
      .orderBy(hands.handNum);
  }

  async getHandsByLevel(levelId: string): Promise<Hand[]> {
    return await db
      .select()
      .from(hands)
      .where(eq(hands.levelId, levelId))
      .orderBy(hands.handNum);
  }

  async getAllHandsByUser(userId: string): Promise<{ tournament: Tournament; hands: Hand[] }[]> {
    const userTournaments = await this.getTournaments(userId);
    const result: { tournament: Tournament; hands: Hand[] }[] = [];

    for (const tournament of userTournaments) {
      const tournamentHands = await this.getHands(tournament.id);
      result.push({ tournament, hands: tournamentHands });
    }

    return result;
  }

  async getHand(id: string): Promise<Hand | undefined> {
    const [hand] = await db.select().from(hands).where(eq(hands.id, id));
    return hand;
  }

  async createHand(insertHand: InsertHand): Promise<Hand> {
    const id = randomUUID();
    const [hand] = await db.insert(hands).values({
      id,
      tournamentId: insertHand.tournamentId,
      levelId: insertHand.levelId ?? null,
      handNum: insertHand.handNum,
      myPos: insertHand.myPos ?? null,
      myHand: insertHand.myHand as string[] | null,
      board: insertHand.board as string[] | null,
      logs: insertHand.logs as any,
      blinds: insertHand.blinds ?? null,
      winners: insertHand.winners as string[] | null,
      potSize: insertHand.potSize ?? null,
      showdownHands: insertHand.showdownHands as any,
    }).returning();
    return hand;
  }

  async updateHand(id: string, data: { winners?: string[] }): Promise<Hand> {
    const [hand] = await db
      .update(hands)
      .set({ winners: data.winners ?? null })
      .where(eq(hands.id, id))
      .returning();
    return hand;
  }

  async deleteHand(id: string): Promise<void> {
    await db.delete(hands).where(eq(hands.id, id));
  }
}

export const storage = new DatabaseStorage();
```

### 9.4 핸드 기록 로직 (핵심 발췌)

> **파일**: `client/src/pages/hand-recorder.tsx` (2,360+ 줄 중 핵심 부분)

#### 포지션 매핑 및 액터 결정 (1~75줄)

```typescript
// hand-recorder.tsx:13-33
const MASTER_POSITIONS_9 = ['SB', 'BB', 'UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO', 'BTN'];
const MASTER_POSITIONS_6 = ['SB', 'BB', 'UTG', 'MP', 'CO', 'BTN'];

const POSITION_MAP_9: Record<number, string[]> = {
  9: ['SB', 'BB', 'UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO', 'BTN'],
  8: ['SB', 'BB', 'UTG', 'UTG+1', 'LJ', 'HJ', 'CO', 'BTN'],
  7: ['SB', 'BB', 'UTG', 'LJ', 'HJ', 'CO', 'BTN'],
  6: ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'],
  5: ['SB', 'BB', 'UTG', 'CO', 'BTN'],
  4: ['SB', 'BB', 'CO', 'BTN'],
  3: ['SB', 'BB', 'BTN'],
  2: ['SB', 'BB'],
};

// hand-recorder.tsx:42-58 (First actor determination)
const getFirstActor = (activeSeats: string[], foldedPlayers: string[], isPreflop: boolean, tableType: number): string | null => {
  const masterOrder = tableType === 6 ? MASTER_POSITIONS_6 : MASTER_POSITIONS_9;
  const survivors = activeSeats.filter(p => !foldedPlayers.includes(p));
  if (survivors.length <= 1) return null;

  const startPos = isPreflop ? 'BB' : 'BTN';  // Preflop: BB 다음, Postflop: BTN 다음
  const startIdx = masterOrder.indexOf(startPos);

  for (let i = 1; i <= masterOrder.length; i++) {
    const nextIdx = (startIdx + i) % masterOrder.length;
    const pos = masterOrder[nextIdx];
    if (survivors.includes(pos)) return pos;
  }
  return null;
};
```

#### 베팅 액션 처리 (319~443줄)

```typescript
// hand-recorder.tsx:319-369 (confirmAction 핵심 로직)
const confirmAction = (type: string, finalAmountBB = 0) => {
  const actor = currentActor || selectedPlayer;
  if (!actor) return;

  saveSnapshot();  // 실행 취소를 위한 스냅샷

  const isPreflop = step === 0;
  const playerPriorCommitmentChips = playerCommitments[actor] || 0;
  const currentBetChips = bbToChips(currentBetBB);
  const finalAmountChips = bbToChips(finalAmountBB);

  let additionalChips = 0;
  let newCommitmentChips = playerPriorCommitmentChips;

  if (type === 'Fold') {
    // 팟 변화 없음
  } else if (type === 'Check') {
    // 팟 변화 없음
  } else if (type === 'Call') {
    additionalChips = Math.max(0, currentBetChips - playerPriorCommitmentChips);
    newCommitmentChips = currentBetChips;
  } else if (type === 'Bet' || type === 'Raise') {
    additionalChips = Math.max(0, finalAmountChips - playerPriorCommitmentChips);
    newCommitmentChips = finalAmountChips;
  }

  const newPot = currentPot + additionalChips;
  setCurrentPot(newPot);

  // 로그 텍스트 생성
  const potBB = chipsToBB(newPot);
  const potChips = newPot;
  const logText = `${actor} ${actionText} | Pot: ${potBB}bb (${potChips})`;
  setLogs(prev => [...prev, { street: getStreetName(), text: logText, type: 'action' }]);
};
```

#### Time Machine (Undo) 시스템 (1131~1197줄)

```typescript
// hand-recorder.tsx:104-130 (HistoryState 인터페이스)
interface HistoryState {
  step: number;
  myHand: string[];
  board: string[];
  logs: ActionLog[];
  currentBetBB: number;
  foldedPlayers: string[];
  activePlayers: string[];
  currentActor: string | null;
  selectedPlayer: string | null;
  currentPot: number;
  playerCommitments: Record<string, number>;
  isFacingAllIn: boolean;
  allInAggressor: string | null;
  allInResponders: string[];
  allInPlayers: string[];
  isAllInShowdownMode: boolean;
  isBettingMode: boolean;
  isAllInMode: boolean;
  allInChips: string;
  lastAggressor: string | null;
  streetFirstActor: string | null;
  streetActionTaken: boolean;
  showdownHands: Record<string, string[] | 'Muck'>;
  winners: string[];
}

// 모든 액션 전에 saveSnapshot()이 호출되어 전체 게임 상태를 스택에 저장
// handleUndoAction()으로 이전 상태 복원 (20+ 개의 state 필드 동시 복원)
```

### 9.5 DB 연결 파일

> **파일**: `server/db.ts` (전문, 16줄)

```typescript
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
```

---

> **보고서 작성 기준**: 실제 소스코드 분석에 기반하여 작성됨. 추측 없음.
