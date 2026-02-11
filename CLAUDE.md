# CLAUDE.md — Poker Hand Logger v2

## 프로젝트 개요

포커 핸드 플레이를 구조화된 이벤트 데이터로 기록하는 로컬 웹앱.
3단계 영상 제작 파이프라인의 첫 번째 제품: ① 핸드 로그 → ② 타임스탬프 에디터 → ③ Remotion HUD 렌더러

## 핵심 문서

- `SYSTEM_DESIGN.md` — 아키텍처, 데이터 모델, DB 스키마, 상태 머신, 파이프라인 연결 설계
- `POKER_LOGIC_REFERENCE.md` — 기존 앱에서 추출한 검증된 포커 로직 상세 (포지션, 베팅, 올인 5분기, 쇼다운 등)

작업 전 반드시 두 문서를 읽고 시작할 것.

## 작업 일지 (Work Log)

- `docs/` 디렉토리에 `WORK_LOG_YYYY-MM-DD.md` 형식으로 작업 일지를 관리한다
- **매 세션 시작 시** `docs/` 디렉토리에서 가장 최신 날짜의 작업 일지를 읽고 맥락을 파악한 후 작업을 시작할 것
- 작업 일지에는 다음 내용을 포함한다:
  - 완료된 Phase 요약
  - 당일 수행한 작업 상세 (문제 → 수정 → 변경 파일)
  - 현재 프로젝트 상태 (빌드/테스트, 파일 구조)
  - 알려진 이슈 / 개선 여지
  - 다음 세션 작업 후보
- 작업 종료 시 또는 사용자 요청 시 새 작업 일지를 작성하거나 기존 일지를 업데이트한다

## 기술 스택

- **Next.js 14** (App Router) + **TypeScript** (strict mode)
- **React 18** + **Tailwind CSS v4** + **shadcn/ui**
- **Zustand** (도메인별 스토어 분리)
- **SQLite** (better-sqlite3) + **Drizzle ORM**
- **Zod** (런타임 밸리데이션)
- **Vitest** (도메인 로직 테스트)
- **pokersolver** (핸드 평가)

## 아키텍처 규칙 (절대 위반 금지)

### 의존성 방향

```
domain/ → 외부 의존 없음 (순수 TypeScript만)
data/ → domain/ 타입만 import 가능
store/ → domain/, data/ import 가능
hooks/ → store/, domain/ import 가능
components/ → store/, domain/ 타입, hooks/ import 가능
app/api/ → data/ import 가능
pipeline/ → domain/ 타입만 import 가능
```

**금지 사항:**
- `domain/`에서 React, DB, HTTP 어떤 것도 import 금지
- `components/`에서 `data/` 직접 접근 금지
- `app/api/`에서 `store/` 접근 금지

### domain/ 은 순수 함수만

- 모든 포커 로직은 `(state, input) → newState` 형태의 순수 함수
- 부수 효과(side effect) 없음, 외부 상태 참조 없음
- 모든 함수는 단위 테스트 가능해야 함

## 코딩 컨벤션

### TypeScript

- `any` 사용 금지. 타입을 모르면 `unknown`을 쓰고 좁혀라
- `as` 타입 단언 최소화. 타입 가드 또는 Zod 파싱 사용
- 모든 도메인 타입은 `domain/poker/types.ts`에서 중앙 관리
- Union 타입의 분기는 exhaustive check (switch + default never)

### 파일/함수 크기

- 단일 파일 300줄 이하. 넘으면 분리
- 단일 함수 50줄 이하. 넘으면 헬퍼로 추출
- 컴포넌트당 하나의 책임. 컴포넌트 내부에 비즈니스 로직 넣지 말 것

### 네이밍

- 파일: kebab-case (`betting-control.tsx`, `hand-evaluator.ts`)
- 타입/인터페이스: PascalCase (`HandEvent`, `BlindStructure`)
- 함수/변수: camelCase (`getNextActor`, `currentBet`)
- 상수: UPPER_SNAKE_CASE (`POSITION_MAP_9`, `MASTER_POSITIONS`)
- Zustand 스토어: `use{Name}Store` (`useRecorderStore`)

### Import 순서

```typescript
// 1. 외부 라이브러리
import { useState } from 'react';
import { create } from 'zustand';

// 2. domain/ (빈 줄로 구분)
import type { HandEvent, Position } from '@/domain/poker/types';
import { getNextActor } from '@/domain/poker/position';

// 3. data/
import { handRepo } from '@/data/repositories/hand.repo';

// 4. store/
import { useRecorderStore } from '@/store/recorder.store';

// 5. components/ (상대 경로)
import { CardDisplay } from './card-display';
```

## 데이터 모델 핵심 원칙

### 이벤트 기반 (Event-Sourced)

- 모든 액션은 `HandEvent` 객체로 기록 (텍스트 로그 아님)
- 이벤트는 append-only. 수정/삭제 없음
- 텍스트 로그는 이벤트에서 **생성**하는 것 (역방향은 하지 않음)
- Undo = 마지막 이벤트 제거 + 이전 상태 복원

### DB 저장

- `hands.events` 컬럼에 `HandEvent[]`를 JSON으로 저장
- 조회 편의를 위한 파생 필드 (heroPosition, winners 등)는 events에서 계산 가능하지만 인덱싱/필터링용으로 별도 저장
- 파생 필드와 events 간 불일치가 생기면 events가 진실의 원천(source of truth)

## 디자인 가이드라인

### MCP 활용

- **Google Stitch MCP**가 설치되어 있음
- UI 컴포넌트 디자인 시 Stitch를 활용하여 최신 디자인 트렌드 반영
- 새 컴포넌트나 페이지 디자인 시 Stitch에서 레퍼런스를 먼저 탐색할 것

### 디자인 원칙

- **모바일 퍼스트**: 포커 테이블에서 폰으로 기록하는 상황. 최대 너비 448px (max-w-md)
- **다크 모드 기본**: 포커룸은 어두운 환경. 밝은 테마 불필요
- **터치 최적화**: 모든 버튼 최소 48px 높이, 손가락으로 정확히 누를 수 있는 간격
- **즉각적 피드백**: 액션 버튼 press 시 시각적 반응 (scale, translate-y)
- **정보 밀도**: 팟 크기, BB 환산, 현재 액터 등 핵심 정보는 항상 보여야 함
- **카드 가독성**: 수트별 색상 구분 명확 (♠검정 ♥빨강 ♦파랑 ♣녹색)

### 색상 시스템

```
배경: slate-900 ~ slate-950
카드: white 바탕 + 수트 컬러
포지션 뱃지: slate-700 (기본), yellow-500 (히어로), rose-500 (현재 액터)
액션 버튼:
  FOLD: slate-800
  CHECK: emerald-700
  CALL: blue-600
  BET/RAISE: rose-700
  ALL-IN: amber-500 → amber-700 그라데이션
  RE-JAM: amber 그라데이션 + bold
  SHORT ALL-IN: cyan-600
팟/금액: cyan-400 (BB 표시), accent (팟 강조)
승자: primary + Trophy 아이콘
```

### 타이포그래피

```
제목/레이블: font-pixel (픽셀 폰트 — 게임 느낌)
숫자/금액: font-code (모노스페이스 — 정렬, 가독성)
본문: 시스템 기본 sans-serif
```

### 애니메이션

```
카드 입력: animate-fade-in
패널 등장: animate-slide-up
현재 액터 강조: animate-pulse
승리 버튼: animate-pulse
횡스크롤 화살표: animate-bounce-horizontal
```

## 개발 워크플로우

### Phase별 진행

```
Phase 1: 프로젝트 셋업 + DB 스키마 + 도메인 타입
Phase 2: 도메인 로직 (position, betting, pot, hand-state machine) + 테스트
Phase 3: API routes + repositories
Phase 4: UI — 토너먼트/레벨 관리
Phase 5: UI — 핸드 레코더
Phase 6: UI — 히스토리 + 내보내기
Phase 7: 파이프라인 연결
```

각 Phase 완료 후 다음으로 넘어갈 것. 한 Phase 안에서도 파일 단위로 완성-테스트-커밋.

### 테스트 필수 대상

```
반드시 테스트:
  - domain/poker/position.ts (포지션 매핑, 첫/다음 액터)
  - domain/poker/betting.ts (베팅 계산, 유효 액션)
  - domain/poker/pot.ts (초기 팟, 사이드팟)
  - domain/hand-state/machine.ts (상태 전환 전체)
  - domain/hand-state/validators.ts (유효성 검증)

테스트 불필요:
  - UI 컴포넌트 (수동 테스트)
  - API routes (통합 테스트 시 수동)
  - DB repositories (스키마 검증은 Drizzle가 담당)
```

### 커밋 메시지

```
feat: 새 기능
fix: 버그 수정
refactor: 구조 변경 (동작 변화 없음)
test: 테스트 추가/수정
docs: 문서 변경
style: 코드 포맷팅 (동작 변화 없음)
```

## 포커 도메인 지식 (개발 시 참고)

### 자주 혼동되는 개념

- **커밋먼트 vs 베팅**: 커밋먼트는 이 스트릿에서 넣은 총액. 콜 금액 = 상대 커밋먼트 - 내 커밋먼트
- **BB Ante vs Per-Person Ante**: 오프라인은 BB가 앤티 전액 납부, 온라인은 각자
- **올인 for less**: 상대 베팅보다 적은 금액으로 올인 → 차액 리펀드 필요
- **BB Option**: 프리플랍에서 아무도 레이즈 안 했을 때 BB의 특수 상황 (Check 가능)
- **Walk (먹을)**: 모두 폴드하여 BB가 자동 승리

### 올인 대응 5가지 (POKER_LOGIC_REFERENCE.md 섹션 8 참조)

1. **FOLD** — 포기
2. **CALL (Cover)** — 올인 금액 매칭 (스택이 충분)
3. **SHORT ALL-IN** — 올인보다 적은 금액으로 올인 (숏스택)
4. **RAISE** — 일반 레이즈 (올인 아님)
5. **RE-JAM** — 올인보다 큰 금액으로 재올인

## 주의사항

- 이 앱은 로컬에서만 실행됨. 인증/보안은 불필요
- 모바일 브라우저에서 주로 사용됨. 데스크톱은 부차적
- 기존 앱 사용자(현규)의 UX 경험을 최대한 보존할 것
- 텍스트 로그 포맷은 **절대** 데이터 저장에 사용하지 말 것 (표시용으로만)
