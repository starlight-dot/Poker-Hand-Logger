# Poker Hand Logger v2 — System Design Document

> **목적**: 포커 핸드 플레이 로그를 구조화된 이벤트 데이터로 기록하는 로컬 웹앱  
> **파이프라인 위치**: ① 핸드 로그 → ② 타임스탬프 에디터 → ③ Remotion HUD 렌더러  
> **설계 원칙**: 도메인 분리, 이벤트 기반 데이터, 파이프라인 호환성  

---

## 1. 아키텍처 개요

### 1.1 기술 스택

| 레이어 | 기술 | 선택 이유 |
|--------|------|-----------|
| **프레임워크** | Next.js 14 (App Router) | 로컬 실행 + API Routes 내장 + 파일 기반 라우팅 |
| **언어** | TypeScript 5.x (strict mode) | 타입 안전성, 도메인 모델 강제 |
| **UI** | React 18 + Tailwind CSS + shadcn/ui | 기존 앱 스타일 계승, 빠른 UI 구성 |
| **상태관리** | Zustand (도메인별 스토어 분리) | 가벼움, 미들웨어 지원, DevTools |
| **DB** | SQLite (better-sqlite3) + Drizzle ORM | 로컬 실행, 설치 불필요, 파일 하나로 백업 |
| **밸리데이션** | Zod | 스키마 정의 + 런타임 검증 통합 |
| **애니메이션** | Framer Motion | 기존 앱 계승 |
| **테스트** | Vitest + Testing Library | 포커 로직 단위 테스트 필수 |

### 1.2 왜 SQLite인가

- 로컬 앱이므로 외부 DB 서버 불필요
- `.db` 파일 하나로 백업/이동/공유 가능
- 나중에 ② 타임스탬프 에디터에서 같은 DB 파일을 열어서 작업 가능
- JSON export는 언제든 가능 (파이프라인 연결용)

---

## 2. 디렉토리 구조

```
poker-hand-logger/
│
├── src/
│   ├── app/                          # Next.js App Router (페이지 + API)
│   │   ├── layout.tsx                # 루트 레이아웃
│   │   ├── page.tsx                  # 홈 (토너먼트 목록)
│   │   ├── tournament/
│   │   │   └── [id]/
│   │   │       ├── page.tsx          # 세션(레벨) 매니저
│   │   │       └── level/
│   │   │           └── [levelId]/
│   │   │               ├── page.tsx  # 핸드 히스토리
│   │   │               └── record/
│   │   │                   └── page.tsx  # 핸드 레코더
│   │   └── api/
│   │       ├── tournaments/
│   │       │   └── route.ts
│   │       ├── levels/
│   │       │   └── route.ts
│   │       ├── hands/
│   │       │   └── route.ts
│   │       └── export/
│   │           └── route.ts          # JSON/텍스트 내보내기
│   │
│   ├── domain/                       # 🎯 핵심: 순수 도메인 로직 (UI/DB 무관)
│   │   ├── poker/
│   │   │   ├── types.ts              # 포커 도메인 타입 전체 정의
│   │   │   ├── constants.ts          # 포지션, 카드, 수트 상수
│   │   │   ├── position.ts           # 포지션 매핑, 첫 액터 결정
│   │   │   ├── betting.ts            # 베팅 계산 (팟, 커밋먼트, 유효 액션)
│   │   │   ├── pot.ts                # 팟 계산, 사이드팟 로직
│   │   │   ├── hand-evaluator.ts     # 핸드 강도 평가 (pokersolver 래퍼)
│   │   │   ├── street.ts             # 스트릿 전환 로직
│   │   │   └── __tests__/            # 도메인 로직 단위 테스트
│   │   │       ├── position.test.ts
│   │   │       ├── betting.test.ts
│   │   │       ├── pot.test.ts
│   │   │       └── street.test.ts
│   │   │
│   │   └── hand-state/
│   │       ├── types.ts              # HandState 머신 타입
│   │       ├── machine.ts            # 핸드 진행 상태 머신 (순수 함수)
│   │       ├── actions.ts            # 상태 전환 액션 정의
│   │       ├── validators.ts         # 상태 전환 유효성 검증
│   │       ├── snapshot.ts           # Undo/Redo 스냅샷 관리
│   │       └── __tests__/
│   │           ├── machine.test.ts
│   │           └── snapshot.test.ts
│   │
│   ├── data/                         # 데이터 레이어 (DB 스키마 + 저장소)
│   │   ├── schema.ts                 # Drizzle 테이블 정의
│   │   ├── db.ts                     # SQLite 연결
│   │   ├── repositories/
│   │   │   ├── tournament.repo.ts
│   │   │   ├── level.repo.ts
│   │   │   └── hand.repo.ts
│   │   └── migrations/               # Drizzle 마이그레이션
│   │
│   ├── store/                        # Zustand 스토어 (UI 상태)
│   │   ├── recorder.store.ts         # 핸드 레코더 UI 상태
│   │   ├── table-setup.store.ts      # 테이블 설정 상태
│   │   └── app.store.ts              # 글로벌 앱 상태
│   │
│   ├── components/                   # UI 컴포넌트
│   │   ├── ui/                       # shadcn/ui 기본 컴포넌트
│   │   ├── poker/                    # 포커 전용 컴포넌트
│   │   │   ├── card-display.tsx      # 카드 렌더링
│   │   │   ├── card-picker.tsx       # 카드 선택 UI
│   │   │   ├── table-layout.tsx      # 테이블 좌석 배치
│   │   │   ├── action-panel.tsx      # 액션 버튼 패널
│   │   │   ├── betting-control.tsx   # 베팅 금액 입력
│   │   │   ├── pot-display.tsx       # 팟 표시
│   │   │   ├── log-viewer.tsx        # 액션 로그 뷰어
│   │   │   └── showdown-panel.tsx    # 쇼다운 UI
│   │   ├── tournament/               # 토너먼트 관련 컴포넌트
│   │   │   ├── tournament-list.tsx
│   │   │   ├── tournament-form.tsx
│   │   │   └── level-manager.tsx
│   │   └── layout/                   # 레이아웃 컴포넌트
│   │       ├── header.tsx
│   │       └── navigation.tsx
│   │
│   ├── hooks/                        # 커스텀 훅
│   │   ├── use-hand-recorder.ts      # 레코더 핵심 훅 (store + domain 연결)
│   │   ├── use-card-picker.ts
│   │   ├── use-keyboard-shortcuts.ts
│   │   └── use-undo-redo.ts
│   │
│   ├── lib/                          # 유틸리티
│   │   ├── utils.ts                  # 범용 유틸
│   │   ├── chips.ts                  # BB ↔ 칩 변환
│   │   └── export.ts                 # 데이터 내보내기 포맷터
│   │
│   └── pipeline/                     # 🔗 파이프라인 연결 레이어
│       ├── types.ts                  # 파이프라인 공통 타입 (②③과 공유)
│       ├── hand-to-events.ts         # DB 핸드 → 이벤트 스트림 변환
│       └── export-for-remotion.ts    # Remotion용 JSON 내보내기
│
├── data/                             # SQLite DB 파일 위치
│   └── poker.db
│
├── drizzle.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── package.json
└── README.md
```

### 각 디렉토리의 역할과 경계

| 디렉토리 | 역할 | 의존 가능 | 의존 불가 |
|----------|------|-----------|-----------|
| `domain/` | 순수 포커 비즈니스 로직 | 없음 (외부 의존 0) | UI, DB, HTTP 어떤 것도 import 불가 |
| `data/` | DB 스키마, CRUD | `domain/` 타입만 | UI, Store |
| `store/` | UI 상태 관리 | `domain/`, `data/` | 컴포넌트 직접 참조 불가 |
| `components/` | 순수 렌더링 | `store/`, `domain/` 타입 | `data/` 직접 접근 불가 |
| `hooks/` | store + domain 연결 | `store/`, `domain/` | `data/` 직접 접근 불가 |
| `app/api/` | HTTP 엔드포인트 | `data/` | `store/`, `components/` |
| `pipeline/` | 외부 시스템 연결 | `domain/` 타입 | UI, Store |

---

## 3. 도메인 모델 (핵심)

### 3.1 이벤트 기반 데이터 구조

이 설계의 가장 중요한 결정입니다. 모든 액션을 **구조화된 이벤트**로 기록합니다.

```typescript
// domain/poker/types.ts

// ─── 카드 ───
type Rank = 'A' | 'K' | 'Q' | 'J' | 'T' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2';
type Suit = 's' | 'h' | 'c' | 'd';
type Card = `${Rank}${Suit}`;  // 예: "As", "Kh", "Td"

// ─── 포지션 ───
type Position = 'SB' | 'BB' | 'UTG' | 'UTG1' | 'UTG2' | 'LJ' | 'HJ' | 'CO' | 'BTN';
type TableType = 6 | 9;

// ─── 스트릿 ───
type Street = 'preflop' | 'flop' | 'turn' | 'river';

// ─── 액션 ───
type ActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'allin';
type AllinSubtype = 'standard' | 'short_call' | 'rejam';

// ─── 블라인드 구조 ───
interface BlindStructure {
  sb: number;         // 스몰 블라인드 (칩)
  bb: number;         // 빅 블라인드 (칩)
  ante: number;       // 앤티 (칩)
  anteMode: 'bb_ante' | 'per_person';  // BB앤티(오프라인) vs 인당앤티(온라인)
}

// ─── 플레이어 ───
interface PlayerSeat {
  position: Position;
  stack: number | null;      // 핸드 시작 시 스택 (칩). 모르면 null
  isHero: boolean;
}
```

### 3.2 핸드 이벤트 타입 (핵심 중의 핵심)

```typescript
// domain/poker/types.ts (계속)

// ─── 이벤트 타입 유니온 ───

interface HandStartEvent {
  type: 'hand_start';
  handNumber: number;
  tableType: TableType;
  playerCount: number;
  blinds: BlindStructure;
  players: PlayerSeat[];
  heroPosition: Position;
  // 메타데이터 (선택)
  meta?: {
    remainingStack?: number;
    totalPlayers?: number;
    remainingPlayers?: number;
  };
}

interface HoleCardsEvent {
  type: 'hole_cards';
  cards: [Card, Card];       // 정확히 2장
}

interface StreetEvent {
  type: 'street';
  street: 'flop' | 'turn' | 'river';
  cards: Card[];             // 플랍: 3장, 턴: 1장, 리버: 1장
}

interface ActionEvent {
  type: 'action';
  street: Street;
  player: Position;
  action: ActionType;
  amount?: number;           // 칩 단위 (fold/check는 없음)
  amountBB?: number;         // BB 단위 (표시용)
  isAllin?: boolean;         // 올인 여부
  allinSubtype?: AllinSubtype;
  potAfter: number;          // 이 액션 후 팟 크기 (칩)
  potAfterBB: number;        // 이 액션 후 팟 크기 (BB)
}

interface ShowdownEvent {
  type: 'showdown';
  hands: Record<Position, {
    cards: [Card, Card] | null;  // null = Muck
    handRank?: string;           // 예: "Two Pair, Aces and Kings"
  }>;
}

interface PotAwardedEvent {
  type: 'pot_awarded';
  winners: Position[];
  amount: number;            // 칩
  amountBB: number;
  isChop: boolean;           // 쵸핑 여부
  // 사이드팟이면 메인팟과 구분
  potType?: 'main' | 'side';
  potIndex?: number;         // 사이드팟 번호
}

// ─── 핸드 이벤트 유니온 ───
type HandEvent =
  | HandStartEvent
  | HoleCardsEvent
  | StreetEvent
  | ActionEvent
  | ShowdownEvent
  | PotAwardedEvent;

// ─── 완성된 핸드 ───
interface CompletedHand {
  id: string;                // UUID
  tournamentId: string;
  levelId: string;
  handNumber: number;
  events: HandEvent[];       // 🎯 이벤트 스트림 = 핸드의 전체 기록
  board: Card[];             // 최종 보드 (events에서 파생 가능하지만 조회 편의용)
  heroCards: [Card, Card];
  heroPosition: Position;
  winners: Position[];
  finalPot: number;          // 칩
  finalPotBB: number;
  result: 'win' | 'lose' | 'chop' | 'fold';  // 히어로 기준
  createdAt: string;         // ISO 8601
}
```

### 3.3 이벤트 구조의 장점

이 구조가 기존 텍스트 로그 대비 압도적으로 유리한 이유:

**① Remotion 직접 연결**: 각 이벤트에 타임스탬프만 붙이면 HUD가 바로 반응
```typescript
// 타임스탬프 에디터에서 추가하는 것
interface TimestampedEvent extends HandEvent {
  timestamp: number;  // 영상 기준 초 단위
}
```

**② 파싱 불필요**: 텍스트 정규식 파싱 0. 모든 필드가 구조화됨

**③ 역방향 생성 가능**: 이 구조에서 사람이 읽을 수 있는 텍스트 로그를 생성하는 건 쉬움
```typescript
function eventToText(event: ActionEvent): string {
  const action = event.action.charAt(0).toUpperCase() + event.action.slice(1);
  const amount = event.amount ? ` ${event.amountBB}bb (${event.amount})` : '';
  return `${event.player} ${action}${amount} | Pot: ${event.potAfterBB}bb (${event.potAfter})`;
}
```

**④ 통계 분석 용이**: VPIP, PFR, 3Bet 등 스탯을 이벤트 필터링만으로 계산 가능

**⑤ 불변성**: 이벤트는 추가만 됨 (append-only). Undo는 마지막 이벤트 제거로 구현

---

## 4. DB 스키마

```typescript
// data/schema.ts

import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// ─── 토너먼트 ───
export const tournaments = sqliteTable('tournaments', {
  id: text('id').primaryKey(),                    // UUID
  name: text('name').notNull(),                   // 대회명 (예: "슈퍼컵")
  tableType: integer('table_type').notNull(),     // 6 or 9
  isOnline: integer('is_online', { mode: 'boolean' }).default(false),
  createdAt: text('created_at').notNull(),        // ISO 8601
});

// ─── 레벨 ───
export const levels = sqliteTable('levels', {
  id: text('id').primaryKey(),
  tournamentId: text('tournament_id').notNull().references(() => tournaments.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),                 // "Lv.5"
  sb: integer('sb').notNull(),                    // 스몰블라인드 (칩)
  bb: integer('bb').notNull(),                    // 빅블라인드 (칩)
  ante: integer('ante').notNull().default(0),
  anteMode: text('ante_mode').notNull().default('bb_ante'),  // 'bb_ante' | 'per_person'
  sortOrder: integer('sort_order').notNull(),
  createdAt: text('created_at').notNull(),
});

// ─── 핸드 ───
export const hands = sqliteTable('hands', {
  id: text('id').primaryKey(),
  tournamentId: text('tournament_id').notNull().references(() => tournaments.id, { onDelete: 'cascade' }),
  levelId: text('level_id').notNull().references(() => levels.id, { onDelete: 'cascade' }),
  handNumber: integer('hand_number').notNull(),

  // 구조화된 이벤트 스트림 (JSON)
  events: text('events', { mode: 'json' }).notNull(),           // HandEvent[]

  // 조회 편의를 위한 파생 필드 (events에서 계산 가능하지만 인덱싱/필터링용)
  heroPosition: text('hero_position').notNull(),                 // Position
  heroCards: text('hero_cards', { mode: 'json' }).notNull(),     // [Card, Card]
  board: text('board', { mode: 'json' }),                        // Card[] | null
  winners: text('winners', { mode: 'json' }).notNull(),          // Position[]
  finalPot: integer('final_pot').notNull(),                       // 칩
  finalPotBB: integer('final_pot_bb').notNull(),
  result: text('result').notNull(),                               // 'win' | 'lose' | 'chop' | 'fold'

  // 메타데이터
  playerCount: integer('player_count').notNull(),
  remainingStack: integer('remaining_stack'),
  totalPlayers: integer('total_players'),
  remainingPlayers: integer('remaining_players'),

  createdAt: text('created_at').notNull(),
});
```

---

## 5. 핸드 상태 머신 (Hand State Machine)

핸드 레코더의 핵심 로직입니다. **순수 함수**로 구현하여 UI와 완전히 분리합니다.

```typescript
// domain/hand-state/types.ts

interface HandState {
  // 진행 상태
  phase: 'setup' | 'preflop' | 'flop_input' | 'flop_action' | 'turn_input' | 'turn_action'
       | 'river_input' | 'river_action' | 'showdown' | 'allin_runout' | 'complete';

  // 테이블 정보
  tableType: TableType;
  playerCount: number;
  blinds: BlindStructure;
  players: PlayerSeat[];
  heroPosition: Position;

  // 카드
  heroCards: [Card, Card] | null;
  board: Card[];

  // 베팅 상태
  currentStreet: Street;
  currentBet: number;            // 현재 스트릿의 최고 베팅 (칩)
  pot: number;                   // 현재 팟 (칩)
  playerCommitments: Record<Position, number>;  // 현재 스트릿 커밋먼트

  // 플레이어 상태
  activePlayers: Position[];     // 아직 참여 중인 플레이어
  foldedPlayers: Position[];
  allinPlayers: Position[];
  currentActor: Position | null; // 현재 행동할 차례

  // 올인 추적
  facingAllin: boolean;
  allinAggressor: Position | null;
  allinResponders: Position[];

  // 쇼다운
  showdownHands: Record<Position, [Card, Card] | 'muck'>;

  // 이벤트 기록 (핵심!)
  events: HandEvent[];

  // Undo 스택
  history: HandState[];          // 이전 상태 스냅샷
}
```

### 5.1 상태 전환 함수 (순수 함수)

```typescript
// domain/hand-state/machine.ts

// 모든 상태 전환은 순수 함수: (현재 상태, 입력) → 새 상태
// 부수 효과 없음, 테스트 용이

type HandAction =
  | { type: 'SET_HERO_CARDS'; cards: [Card, Card] }
  | { type: 'PLAYER_ACTION'; player: Position; action: ActionType; amount?: number }
  | { type: 'DEAL_FLOP'; cards: [Card, Card, Card] }
  | { type: 'DEAL_TURN'; card: Card }
  | { type: 'DEAL_RIVER'; card: Card }
  | { type: 'SET_SHOWDOWN_HAND'; player: Position; cards: [Card, Card] | 'muck' }
  | { type: 'FINALIZE' }
  | { type: 'UNDO' };

function handReducer(state: HandState, action: HandAction): HandState {
  // 1. 유효성 검증 (validators.ts)
  // 2. 상태 전환 로직
  // 3. 이벤트 생성 & 추가
  // 4. 다음 액터 결정
  // 5. 페이즈 자동 전환 (폴드아웃, 스트릿 완료 등)
  // → 새 HandState 반환 (불변)
}
```

### 5.2 핵심: 상태 전환 시 이벤트가 자동 생성됨

```typescript
// domain/hand-state/actions.ts

// 예: PLAYER_ACTION 처리
function applyPlayerAction(state: HandState, player: Position, action: ActionType, amount?: number): HandState {
  // 1. 베팅 계산
  const betResult = calculateBet(state, player, action, amount);

  // 2. 이벤트 생성
  const event: ActionEvent = {
    type: 'action',
    street: state.currentStreet,
    player,
    action,
    amount: betResult.additionalChips,
    amountBB: betResult.additionalBB,
    isAllin: betResult.isAllin,
    allinSubtype: betResult.allinSubtype,
    potAfter: betResult.newPot,
    potAfterBB: betResult.newPotBB,
  };

  // 3. 새 상태 반환 (이벤트 포함)
  return {
    ...state,
    pot: betResult.newPot,
    currentBet: betResult.newCurrentBet,
    playerCommitments: betResult.newCommitments,
    foldedPlayers: action === 'fold'
      ? [...state.foldedPlayers, player]
      : state.foldedPlayers,
    allinPlayers: betResult.isAllin
      ? [...state.allinPlayers, player]
      : state.allinPlayers,
    events: [...state.events, event],         // 🎯 이벤트 자동 추가
    currentActor: getNextActor(state, player), // 다음 액터
    history: [...state.history, state],        // Undo용 스냅샷
  };
}
```

---

## 6. UX 플로우 (기존 앱 계승)

기존 앱의 UX 흐름을 그대로 유지합니다. 내부 구조만 바뀝니다.

```
[토너먼트 목록] → [레벨/세션 매니저] → [핸드 레코더] → [히스토리 뷰어]
```

### 6.1 핸드 레코더 스텝 (기존과 동일)

```
┌─────────────────────────────────────────┐
│  SETUP                                  │
│  테이블 타입(9/6) → 인원 → 포지션 선택   │
│  → 메타데이터(스택, 인원수)              │
└──────────────┬──────────────────────────┘
               ▼
┌─────────────────────────────────────────┐
│  PREFLOP                                │
│  홀카드 2장 입력 → 프리플랍 액션 진행    │
└──────────────┬──────────────────────────┘
               ▼
┌─────────────────────────────────────────┐
│  FLOP                                   │
│  플랍 3장 입력 → 플랍 액션 진행          │
└──────────────┬──────────────────────────┘
               ▼
┌─────────────────────────────────────────┐
│  TURN                                   │
│  턴 1장 입력 → 턴 액션 진행              │
└──────────────┬──────────────────────────┘
               ▼
┌─────────────────────────────────────────┐
│  RIVER                                  │
│  리버 1장 입력 → 리버 액션 진행          │
└──────────────┬──────────────────────────┘
               ▼
┌─────────────────────────────────────────┐
│  SHOWDOWN / COMPLETE                    │
│  상대 핸드 입력/Muck → 승자 자동 결정    │
└─────────────────────────────────────────┘

※ 자동 분기:
  - 폴드아웃 → 즉시 pot_awarded → COMPLETE
  - 올인 쇼다운 → ALLIN_RUNOUT → 남은 보드 입력 → SHOWDOWN
  - 먹을(Walk) → BB 자동 승자 → COMPLETE
```

---

## 7. 완성된 핸드 데이터 예시

### 7.1 풀 핸드 (리버까지 진행, CO 폴드)

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "tournamentId": "t-001",
  "levelId": "l-005",
  "handNumber": 3,
  "heroPosition": "BTN",
  "heroCards": ["As", "Kh"],
  "board": ["Jd", "Ts", "3c", "7h", "2s"],
  "winners": ["BTN"],
  "finalPot": 11725,
  "finalPotBB": 58.6,
  "result": "win",
  "playerCount": 6,
  "remainingStack": 18275,
  "totalPlayers": 150,
  "remainingPlayers": 45,
  "events": [
    {
      "type": "hand_start",
      "handNumber": 3,
      "tableType": 9,
      "playerCount": 6,
      "blinds": { "sb": 100, "bb": 200, "ante": 25, "anteMode": "bb_ante" },
      "players": [
        { "position": "SB",  "stack": null, "isHero": false },
        { "position": "BB",  "stack": null, "isHero": false },
        { "position": "UTG", "stack": null, "isHero": false },
        { "position": "HJ",  "stack": null, "isHero": false },
        { "position": "CO",  "stack": null, "isHero": false },
        { "position": "BTN", "stack": 15000, "isHero": true }
      ],
      "heroPosition": "BTN"
    },
    {
      "type": "hole_cards",
      "cards": ["As", "Kh"]
    },
    {
      "type": "action",
      "street": "preflop",
      "player": "UTG",
      "action": "fold",
      "potAfter": 325,
      "potAfterBB": 1.6
    },
    {
      "type": "action",
      "street": "preflop",
      "player": "HJ",
      "action": "fold",
      "potAfter": 325,
      "potAfterBB": 1.6
    },
    {
      "type": "action",
      "street": "preflop",
      "player": "CO",
      "action": "raise",
      "amount": 1000,
      "amountBB": 5.0,
      "potAfter": 1325,
      "potAfterBB": 6.6
    },
    {
      "type": "action",
      "street": "preflop",
      "player": "BTN",
      "action": "call",
      "amount": 1000,
      "amountBB": 5.0,
      "potAfter": 2325,
      "potAfterBB": 11.6
    },
    {
      "type": "action",
      "street": "preflop",
      "player": "SB",
      "action": "fold",
      "potAfter": 2325,
      "potAfterBB": 11.6
    },
    {
      "type": "action",
      "street": "preflop",
      "player": "BB",
      "action": "fold",
      "potAfter": 2325,
      "potAfterBB": 11.6
    },
    {
      "type": "street",
      "street": "flop",
      "cards": ["Jd", "Ts", "3c"]
    },
    {
      "type": "action",
      "street": "flop",
      "player": "CO",
      "action": "bet",
      "amount": 700,
      "amountBB": 3.5,
      "potAfter": 3025,
      "potAfterBB": 15.1
    },
    {
      "type": "action",
      "street": "flop",
      "player": "BTN",
      "action": "call",
      "amount": 700,
      "amountBB": 3.5,
      "potAfter": 3725,
      "potAfterBB": 18.6
    },
    {
      "type": "street",
      "street": "turn",
      "cards": ["7h"]
    },
    {
      "type": "action",
      "street": "turn",
      "player": "CO",
      "action": "check",
      "potAfter": 3725,
      "potAfterBB": 18.6
    },
    {
      "type": "action",
      "street": "turn",
      "player": "BTN",
      "action": "bet",
      "amount": 2000,
      "amountBB": 10.0,
      "potAfter": 5725,
      "potAfterBB": 28.6
    },
    {
      "type": "action",
      "street": "turn",
      "player": "CO",
      "action": "call",
      "amount": 2000,
      "amountBB": 10.0,
      "potAfter": 7725,
      "potAfterBB": 38.6
    },
    {
      "type": "street",
      "street": "river",
      "cards": ["2s"]
    },
    {
      "type": "action",
      "street": "river",
      "player": "CO",
      "action": "check",
      "potAfter": 7725,
      "potAfterBB": 38.6
    },
    {
      "type": "action",
      "street": "river",
      "player": "BTN",
      "action": "bet",
      "amount": 4000,
      "amountBB": 20.0,
      "potAfter": 11725,
      "potAfterBB": 58.6
    },
    {
      "type": "action",
      "street": "river",
      "player": "CO",
      "action": "fold",
      "potAfter": 11725,
      "potAfterBB": 58.6
    },
    {
      "type": "pot_awarded",
      "winners": ["BTN"],
      "amount": 11725,
      "amountBB": 58.6,
      "isChop": false
    }
  ],
  "createdAt": "2026-02-11T09:30:00.000Z"
}
```

### 7.2 프리플랍 올인 쇼다운 (짧은 핸드)

```json
{
  "handNumber": 7,
  "heroPosition": "BB",
  "heroCards": ["Qh", "Qs"],
  "board": ["Kd", "7s", "2c", "9h", "3d"],
  "winners": ["BB"],
  "finalPot": 24600,
  "result": "win",
  "events": [
    { "type": "hand_start", "..." : "..." },
    { "type": "hole_cards", "cards": ["Qh", "Qs"] },
    {
      "type": "action", "street": "preflop", "player": "BTN",
      "action": "raise", "amount": 600, "amountBB": 3.0,
      "potAfter": 925, "potAfterBB": 4.6
    },
    {
      "type": "action", "street": "preflop", "player": "SB",
      "action": "allin", "amount": 12000, "amountBB": 60.0,
      "isAllin": true, "allinSubtype": "rejam",
      "potAfter": 12925, "potAfterBB": 64.6
    },
    {
      "type": "action", "street": "preflop", "player": "BB",
      "action": "call", "amount": 12000, "amountBB": 60.0,
      "potAfter": 24600, "potAfterBB": 123.0
    },
    {
      "type": "action", "street": "preflop", "player": "BTN",
      "action": "fold",
      "potAfter": 24600, "potAfterBB": 123.0
    },
    { "type": "street", "street": "flop", "cards": ["Kd", "7s", "2c"] },
    { "type": "street", "street": "turn", "cards": ["9h"] },
    { "type": "street", "street": "river", "cards": ["3d"] },
    {
      "type": "showdown",
      "hands": {
        "SB": { "cards": ["Ah", "Kh"], "handRank": "Pair of Kings" },
        "BB": { "cards": ["Qh", "Qs"], "handRank": "Pair of Queens" }
      }
    },
    {
      "type": "pot_awarded", "winners": ["BB"],
      "amount": 24600, "amountBB": 123.0, "isChop": false
    }
  ]
}
```

### 7.3 먹을 (Walk) — BB 자동 승리

```json
{
  "handNumber": 12,
  "heroPosition": "BB",
  "heroCards": ["7d", "2c"],
  "board": null,
  "winners": ["BB"],
  "finalPot": 325,
  "result": "win",
  "events": [
    { "type": "hand_start", "..." : "..." },
    { "type": "hole_cards", "cards": ["7d", "2c"] },
    { "type": "action", "street": "preflop", "player": "UTG", "action": "fold", "potAfter": 325, "potAfterBB": 1.6 },
    { "type": "action", "street": "preflop", "player": "HJ", "action": "fold", "potAfter": 325, "potAfterBB": 1.6 },
    { "type": "action", "street": "preflop", "player": "CO", "action": "fold", "potAfter": 325, "potAfterBB": 1.6 },
    { "type": "action", "street": "preflop", "player": "BTN", "action": "fold", "potAfter": 325, "potAfterBB": 1.6 },
    { "type": "action", "street": "preflop", "player": "SB", "action": "fold", "potAfter": 325, "potAfterBB": 1.6 },
    { "type": "pot_awarded", "winners": ["BB"], "amount": 325, "amountBB": 1.6, "isChop": false }
  ]
}
```

---

## 8. 파이프라인 연결 설계

### 8.1 ② 타임스탬프 에디터가 받는 포맷

```typescript
// pipeline/types.ts

// 타임스탬프 에디터의 입력: 핸드 이벤트 목록
interface TimestampSession {
  videoFile: string;
  videoStartTime: string;          // ISO 8601
  hands: {
    handId: string;
    events: HandEvent[];           // ← 로그 앱에서 생성된 이벤트
  }[];
}

// 타임스탬프 에디터의 출력: 타임스탬프가 붙은 이벤트
interface TimestampedSession {
  videoFile: string;
  hands: {
    handId: string;
    events: (HandEvent & { timestamp: number })[];  // 영상 기준 초
  }[];
}
```

### 8.2 ③ Remotion이 받는 포맷

```typescript
// pipeline/types.ts (계속)

// Remotion의 입력: 타임스탬프 + HUD 설정
interface RemotionInput {
  video: {
    src: string;
    durationSeconds: number;
    fps: number;
  };
  session: TimestampedSession;
  hudConfig: {
    template: string;              // HUD 템플릿 이름
    position: 'top' | 'bottom';
    showStats: boolean;
    cardStyle: 'classic' | 'pixel';
  };
}
```

### 8.3 내보내기 함수

```typescript
// pipeline/export-for-remotion.ts

function exportForTimestampEditor(
  hands: CompletedHand[],
  videoFile: string
): TimestampSession {
  return {
    videoFile,
    videoStartTime: new Date().toISOString(),
    hands: hands.map(h => ({
      handId: h.id,
      events: h.events,
    })),
  };
}
```

---

## 9. 도메인 로직 모듈 상세

### 9.1 포지션 로직 (`domain/poker/position.ts`)

```typescript
// 담당: 테이블 타입/인원에 따른 포지션 배열, 첫 액터 결정, 다음 액터 결정

export function getPositions(tableType: TableType, playerCount: number): Position[];
export function getFirstActor(positions: Position[], foldedPlayers: Position[], street: Street): Position | null;
export function getNextActor(positions: Position[], currentActor: Position, foldedPlayers: Position[], allinPlayers: Position[]): Position | null;
export function isStreetComplete(positions: Position[], currentActor: Position, foldedPlayers: Position[], allinPlayers: Position[], actedPlayers: Position[], currentBet: number, commitments: Record<Position, number>): boolean;
```

### 9.2 베팅 로직 (`domain/poker/betting.ts`)

```typescript
// 담당: 유효 액션 계산, 베팅 금액 계산, 커밋먼트 관리

export function getValidActions(state: HandState): ActionType[];
export function calculateBet(state: HandState, player: Position, action: ActionType, amount?: number): BetResult;
export function getMinRaise(currentBet: number, lastRaiseSize: number, bb: number): number;
export function getMaxBet(playerStack: number): number;
```

### 9.3 팟 로직 (`domain/poker/pot.ts`)

```typescript
// 담당: 팟 크기 계산, 초기 팟 (블라인드+앤티), 사이드팟

export function calculateInitialPot(blinds: BlindStructure, playerCount: number): number;
export function calculateSidePots(players: { position: Position; committed: number; isAllin: boolean }[]): SidePot[];
```

---

## 10. 기존 앱에서 마이그레이션

기존 Replit 앱의 데이터를 새 구조로 변환하는 스크립트:

```typescript
// scripts/migrate-legacy.ts

// 기존 ActionLog 텍스트를 파싱하여 HandEvent[]로 변환
// 정규식 기반, 엣지케이스 처리 포함
// 실행: npx tsx scripts/migrate-legacy.ts --input legacy-export.json --output migrated.json
```

이건 새 앱 완성 후 별도로 작업합니다.

---

## 11. 개발 순서 권장

```
Phase 1: 기반 (1~2일)
  └── 프로젝트 셋업, DB 스키마, 도메인 타입 정의

Phase 2: 도메인 로직 (2~3일)
  └── position.ts, betting.ts, pot.ts, hand-state machine
  └── 단위 테스트 작성 (이 단계에서 로직 검증)

Phase 3: API + 데이터 레이어 (1일)
  └── repositories, API routes, CRUD

Phase 4: UI - 토너먼트/레벨 관리 (1일)
  └── 토너먼트 CRUD, 레벨 매니저

Phase 5: UI - 핸드 레코더 (3~4일)
  └── 테이블 셋업, 카드 피커, 액션 패널, 베팅 컨트롤
  └── 쇼다운, 올인 플로우

Phase 6: UI - 히스토리 + 내보내기 (1일)
  └── 핸드 히스토리 뷰어, JSON/텍스트 내보내기

Phase 7: 파이프라인 연결 (0.5일)
  └── export-for-remotion.ts, 타임스탬프 에디터용 출력
```

---

## 12. 이 설계서의 활용법

이 문서를 Claude Code에 제공하고 Phase별로 개발을 진행합니다.

```
Claude Code에 전달할 컨텍스트:
1. 이 설계서 (SYSTEM_DESIGN.md)
2. 기존 앱 분석 보고서 (POKERLOG_ANALYSIS_REPORT.md)
3. 기존 앱의 hand-recorder.tsx (포커 로직 레퍼런스)
```

각 Phase 시작 시 해당 섹션을 참조하여 구현을 요청하면 됩니다.
