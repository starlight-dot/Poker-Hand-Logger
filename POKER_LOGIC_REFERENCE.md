# Poker Hand Recorder — 로직 레퍼런스 문서

> **출처**: 기존 Replit 앱 `hand-recorder.tsx` (2,365줄)에서 추출  
> **용도**: 새 앱 `domain/` 레이어 구현 시 Claude Code에 레퍼런스로 제공  
> **원칙**: 모든 로직은 실전 검증됨. 새 앱에서는 구조만 바꾸고 로직은 보존할 것

---

## 목차

1. [포지션 시스템](#1-포지션-시스템)
2. [초기 상태 설정](#2-초기-상태-설정)
3. [카드 입력 로직](#3-카드-입력-로직)
4. [일반 베팅 액션](#4-일반-베팅-액션)
5. [베팅 라운드 종료 판정](#5-베팅-라운드-종료-판정)
6. [스트릿 전환](#6-스트릿-전환)
7. [올인 처리 (Standard)](#7-올인-처리-standard)
8. [올인 대응 (Facing All-In)](#8-올인-대응-facing-all-in)
9. [올인 & 쇼다운 위저드](#9-올인--쇼다운-위저드)
10. [쇼다운 & 승자 판정](#10-쇼다운--승자-판정)
11. [핸드 종료 분기 총정리](#11-핸드-종료-분기-총정리)
12. [Undo 시스템](#12-undo-시스템)
13. [핸드 저장 & 초기화](#13-핸드-저장--초기화)
14. [BB 옵션 & 특수 케이스](#14-bb-옵션--특수-케이스)
15. [UI 상태 흐름 (Step 시스템)](#15-ui-상태-흐름-step-시스템)

---

## 1. 포지션 시스템

### 1.1 마스터 포지션 순서

포지션의 **절대 순서**. 모든 "다음 액터" 결정에 이 순서가 사용됨.

```
9-Max: SB → BB → UTG → UTG+1 → UTG+2 → LJ → HJ → CO → BTN
6-Max: SB → BB → UTG → MP → CO → BTN
```

### 1.2 인원별 포지션 매핑

테이블 인원이 줄어들 때 **어떤 포지션이 남는가**를 정의.

**9-Max 테이블:**

| 인원 | 활성 포지션 | 제거된 포지션 |
|------|------------|--------------|
| 9 | SB, BB, UTG, UTG+1, UTG+2, LJ, HJ, CO, BTN | - |
| 8 | SB, BB, UTG, UTG+1, LJ, HJ, CO, BTN | UTG+2 |
| 7 | SB, BB, UTG, LJ, HJ, CO, BTN | UTG+1, UTG+2 |
| 6 | SB, BB, UTG, HJ, CO, BTN | UTG+1, UTG+2, LJ |
| 5 | SB, BB, UTG, CO, BTN | UTG+1, UTG+2, LJ, HJ |
| 4 | SB, BB, CO, BTN | UTG, UTG+1, UTG+2, LJ, HJ |
| 3 | SB, BB, BTN | UTG~CO 전부 |
| 2 | SB, BB | BTN도 제거 |

**6-Max 테이블:**

| 인원 | 활성 포지션 |
|------|------------|
| 6 | SB, BB, UTG, MP, CO, BTN |
| 5 | SB, BB, UTG, CO, BTN |
| 4 | SB, BB, CO, BTN |
| 3 | SB, BB, BTN |
| 2 | SB, BB |

> **주의**: 6-Max에서 6명일 때 HJ가 아니라 **MP**가 사용됨. 9-Max의 6명과 포지션명이 다름.

### 1.3 첫 액터 결정 (getFirstActor)

각 스트릿에서 **처음으로 행동할 플레이어**를 결정하는 로직.

```
입력: 활성 좌석[], 폴드한 플레이어[], 프리플랍 여부, 테이블 타입
출력: 첫 액터의 포지션 (또는 null)

알고리즘:
1. 서바이버 = 활성 좌석 - 폴드한 플레이어
2. 서바이버가 1명 이하면 → null (핸드 종료)
3. 시작점 결정:
   - 프리플랍: BB의 다음 포지션부터 탐색 (즉 UTG부터)
   - 포스트플랍: BTN의 다음 포지션부터 탐색 (즉 SB부터)
4. 마스터 순서를 따라 순환하며 서바이버에 포함된 첫 포지션 반환
```

**구체적 예시:**

```
9-Max, 6명 활성, 프리플랍:
  마스터: SB BB UTG HJ CO BTN
  시작점: BB → BB 다음부터 탐색
  탐색 순서: UTG → HJ → CO → BTN → SB → BB
  → 첫 액터: UTG

9-Max, 6명 활성, CO/BTN 폴드, 포스트플랍:
  서바이버: SB BB UTG HJ
  시작점: BTN → BTN 다음부터 탐색
  탐색 순서: SB → BB → UTG → HJ → CO(X) → BTN(X)
  → 첫 액터: SB
```

### 1.4 다음 액터 결정 (getNextActor)

현재 액터 다음으로 행동할 플레이어를 찾는 로직.

```
입력: 현재 포지션, 활성 좌석[], 제외할 플레이어[], 테이블 타입
출력: 다음 액터의 포지션 (또는 null)

알고리즘:
1. 서바이버 = 활성 좌석 - 제외할 플레이어
2. 서바이버가 1명 이하면 → null
3. 마스터 순서에서 현재 포지션의 인덱스를 찾음
4. 그 다음부터 순환하며 서바이버에 포함된 첫 포지션 반환
```

> **핵심**: "제외할 플레이어"의 정의가 상황마다 다름:
> - 일반 액션 시: 폴드한 플레이어만 제외
> - 올인 대응 시: 폴드 + 올인 완료된 플레이어 모두 제외

---

## 2. 초기 상태 설정

### 2.1 테이블 설정 확인 (confirmTableSetup)

핸드 시작 전 테이블 구성을 확정하는 단계.

```
수행 작업:
1. 활성 플레이어 목록 = 활성 좌석 복사
2. 폴드 플레이어 = 빈 배열
3. 초기 팟 계산
4. 초기 커밋먼트 계산
5. 테이블 설정 화면 닫기
```

### 2.2 초기 팟 계산

```
오프라인 (BB Ante):
  초기팟 = SB + BB + ante
  ※ BB가 앤티 전액을 납부하는 방식

온라인 (Per-Person Ante):
  초기팟 = SB + BB + (ante × playerCount)
  ※ 각 플레이어가 개별적으로 앤티를 납부
```

### 2.3 초기 커밋먼트 계산

각 포지션의 현재 스트릿 커밋먼트(이미 팟에 넣은 금액).

```
SB의 커밋먼트 = SB 금액
BB의 커밋먼트 = BB 금액 + ante (오프라인 BB Ante 시스템)
나머지 전부 = 0

※ 온라인 모드에서도 커밋먼트에는 각자의 앤티가 포함되지 않음
  (앤티는 팟에 들어가지만 베팅 액션과는 별개)
```

> **중요**: 커밋먼트는 **현재 스트릿**에서 넣은 금액만 추적. 스트릿이 바뀌면 0으로 리셋됨.

---

## 3. 카드 입력 로직

### 3.1 카드 입력 규칙

```
step 0 (프리플랍): 히어로 홀카드 2장 입력
step 1 (플랍 입력): 보드에 3장 추가 (총 3장)
step 3 (턴 입력): 보드에 1장 추가 (총 4장)
step 5 (리버 입력): 보드에 1장 추가 (총 5장)
step 8 (올인 런아웃): 보드를 0장부터 5장까지 직접 입력
```

### 3.2 카드 중복 방지

```
사용된 카드 = 히어로 홀카드 + 보드 카드
이미 사용된 카드는 선택 불가 (disabled)

쇼다운 시 추가로:
사용된 카드 = 히어로 홀카드 + 보드 + 이미 기록된 쇼다운 핸드 + 임시 입력 중인 카드
```

### 3.3 카드 리셋 규칙

```
step 0: 홀카드 전부 리셋 → []
step 1: 보드 전부 리셋 → []
step 3: 플랍 3장은 유지, 턴 카드만 제거 → board.slice(0, 3)
step 5: 플랍+턴 4장 유지, 리버만 제거 → board.slice(0, 4)
```

---

## 4. 일반 베팅 액션

### 4.1 액션 타입별 팟/커밋먼트 계산 (confirmAction)

이것이 **가장 핵심적인 베팅 로직**임.

```
입력: 액션 타입 (Fold/Check/Call/Bet/Raise), 최종 금액 (BB 단위)

공통 변수:
  actor = 현재 액터
  playerPriorCommitment = 이 스트릿에서 actor가 이미 넣은 금액 (칩)
  currentBetChips = 현재 스트릿 최고 베팅 (칩)
  finalAmountChips = 입력된 금액을 칩으로 변환

FOLD:
  추가 칩 = 0
  새 커밋먼트 = 변동 없음
  → 폴드 목록에 추가
  → 활성 플레이어에서 제거

CHECK:
  추가 칩 = 0
  새 커밋먼트 = 변동 없음

CALL:
  추가 칩 = max(0, currentBetChips - playerPriorCommitment)
  새 커밋먼트 = currentBetChips
  ※ 이미 일부 커밋한 경우 차액만 추가 (예: SB가 콜하면 SB-BB 차액만)

BET / RAISE:
  추가 칩 = max(0, finalAmountChips - playerPriorCommitment)
  새 커밋먼트 = finalAmountChips
  → currentBetBB = 새 금액으로 업데이트
  → lastAggressor = actor로 설정

모든 경우:
  새 팟 = 현재 팟 + 추가 칩
```

### 4.2 BB↔칩 변환

```
chipsToBB(chips) = chips / bb → 소수점 첫째 자리까지 반올림
bbToChips(bb) = Math.round(bb × bb값)
```

### 4.3 유효 액션 판단

```
프리플랍, BB의 차례, 레이즈 없음 (currentBet = 1BB):
  → BB Option: Check 또는 Raise 가능 (Call 아님!)

currentBet === 0:
  → Check 또는 Bet 가능

currentBet > 0:
  → Fold, Call, Raise 가능

모든 상황:
  → ALL-IN 항상 가능
  → FOLD 항상 가능
```

---

## 5. 베팅 라운드 종료 판정

이 로직이 포커 게임 엔진의 핵심 중 핵심. **프리플랍과 포스트플랍의 종료 조건이 다름**.

### 5.1 Bet/Raise 후

```
Bet 또는 Raise를 한 직후에는 절대 라운드가 끝나지 않음.
isRoundOver = false (무조건)
→ 다른 플레이어들이 이 베팅에 대응해야 하므로
```

### 5.2 프리플랍 종료 조건

```
Case A: 레이즈가 있었던 팟 (lastAggressor !== null)
  종료 조건: 다음 액터 === lastAggressor
  의미: 액션이 한 바퀴 돌아서 마지막으로 레이즈한 사람에게 돌아옴
  예: UTG raises → HJ calls → CO calls → BTN folds → SB folds → BB calls
      → 다음 = UTG = lastAggressor → 라운드 종료

Case B: 림프팟 (lastAggressor === null, 아무도 레이즈 안 함)
  종료 조건: actor === 'BB'
  의미: BB가 행동하면 프리플랍 종료 (BB는 마지막으로 행동)
  예: UTG calls → HJ folds → CO calls → BTN calls → SB calls → BB checks
      → actor = BB → 라운드 종료

※ BB Option: BB가 Check하면 림프팟 종료. BB가 Raise하면 Case A로 전환.
```

### 5.3 포스트플랍 종료 조건

```
Case A: 베팅이 있었던 경우 (lastAggressor !== null)
  종료 조건: 다음 액터 === lastAggressor
  의미: 베터/레이저에게 액션이 돌아옴 = 모두 대응 완료
  예: SB checks → BB bets → SB calls
      → 다음 = BB = lastAggressor → 라운드 종료

Case B: 체크어라운드 (lastAggressor === null)
  종료 조건: 다음 액터 === streetFirstActor
  의미: 첫 액터에게 돌아옴 = 모두 체크 완료
  예: SB checks → BB checks → UTG checks
      → 다음 = SB = streetFirstActor → 라운드 종료
```

### 5.4 폴드아웃 즉시 종료

```
서바이버 = 활성 플레이어 - 폴드한 플레이어
if (서바이버.length <= 1):
  → 현재 액터 = null
  → 즉시 핸드 종료 (승자 결정 화면으로)
  ※ 라운드 종료 판정보다 먼저 체크됨
```

---

## 6. 스트릿 전환

### 6.1 전환 트리거

베팅 라운드가 종료되면 `handleProceedInternal(foldedPlayers)` 호출.

```
현재 step → 다음 step:
  0 (프리플랍 액션) → 1 (플랍 카드 입력)
  2 (플랍 액션) → 3 (턴 카드 입력)
  4 (턴 액션) → 5 (리버 카드 입력)
  6 (리버 액션) → 7 (쇼다운)
```

### 6.2 전환 시 초기화되는 상태

```
스트릿 전환 시 반드시 리셋:
  currentBetBB = 0            (새 스트릿이니까 베팅 없음)
  lastAggressor = null        (아직 아무도 베팅 안 함)
  streetFirstActor = null     (새로 계산될 예정)
  streetActionTaken = false   (아직 액션 없음)
  playerCommitments = 모든 서바이버를 0으로 리셋

새 스트릿 첫 액터:
  포스트플랍이므로 getFirstActor(... isPreflop=false ...) 호출
  → BTN 다음부터 탐색 → SB 또는 그 다음 서바이버
```

### 6.3 리버 → 쇼다운 전환

```
리버 액션 완료 (step 6) 후:
  → step = 7 (쇼다운)
  → currentActor = null
  → showdownHands에 히어로 카드 자동 설정: { [myPos]: myHand }
```

---

## 7. 올인 처리 (Standard)

일반 올인 버튼으로 올인하는 경우. **AllInKeypad에서 칩 금액을 입력받음.**

### 7.1 올인 금액 처리 (handleAllInConfirm)

```
입력: 올인 칩 금액 (직접 입력)

계산:
  totalCommitment = 이전 커밋먼트 + 올인 칩
  currentMaxBetChips = 현재 스트릿 최고 베팅 (칩)

분기 1: 올인 금액 >= 현재 최고 베팅 (일반 올인)
  → currentBetBB 업데이트
  → lastAggressor = actor
  → 다음 플레이어들은 Facing All-In 모드 진입

분기 2: 올인 금액 < 현재 최고 베팅 (올인 for less)
  → 리펀드 발생: refund = currentMaxBetChips - totalCommitment
  → 리펀드 금액은 마지막 어그레서에게 반환
  → adjustedNewPot = currentPot + chips - refundChips
  → currentBetBB 유지 (올인 for less는 베팅 레벨을 바꾸지 않음)
```

### 7.2 올인 후 다음 액터 결정

```
다음 액터 탐색 시 제외 대상:
  폴드한 플레이어 + 올인한 플레이어 (행동 불가)

가능한 액터가 남아있는지 체크:
  playersWhoCanAct = 활성 - 폴드 - 올인

Case A: 행동 가능한 플레이어 0명
  → 전원 올인 또는 폴드 상태
  → 즉시 올인 쇼다운 모드 진입 (step 8)

Case B: 행동 가능한 플레이어 = 올인한 본인뿐
  → 같은 결과, 올인 쇼다운 모드 진입

Case C: 행동 가능한 플레이어가 있음
  → 그 플레이어에게 Facing All-In 상태 진입
  → currentActor = 다음 플레이어
```

### 7.3 AllInKeypad (인라인 올인 — 2151~2228줄)

UI에서 직접 올인 버튼을 눌렀을 때의 처리. `handleAllInConfirm`과 거의 동일하지만 `setTimeout(0)`으로 래핑되어 있음 (React 상태 타이밍 이슈 때문).

**추가 로직: 이전 어그레서가 있는 경우**

```
if (이전 allInAggressor가 있고, 현재 actor와 다르면):
  이전 어그레서를 responders에 추가
  단, cover caller(커버 콜러)는 responders에서 제거
  → 새 올인이 레이즈 역할을 하므로 커버 콜러도 다시 대응해야 함

  allInOnlyResponders = 기존 responders 중 올인 플레이어만 유지
  새 responders = allInOnlyResponders + 이전 어그레서
```

---

## 8. 올인 대응 (Facing All-In)

누군가 올인했을 때, 나머지 플레이어가 선택할 수 있는 **5가지 옵션**.

### 8.1 FOLD

```
처리:
  1. 폴드 로그 추가
  2. 폴드 목록에 추가
  3. actor를 allInResponders에 추가 (대응 완료 표시)

다음 판단:
  남은 비폴드 플레이어 <= 1명 → 핸드 종료 (마지막 1명 승리)
  대응 안 한 플레이어 0명 → 올인 쇼다운 (step 8)
  대응할 플레이어 있음 → 다음 플레이어에게 Facing All-In 유지
```

### 8.2 CALL (Cover)

```
처리:
  1. 콜 금액 = currentBetChips - 이 스트릿 커밋먼트
  2. 팟에 콜 금액 추가
  3. 커밋먼트 업데이트
  4. actor를 allInResponders에 추가

다음 판단 (멀티웨이 체크):
  대응 안 한 플레이어가 남아있으면:
    → 로그: "{actor} CALL (Cover)"
    → 다음 플레이어에게 Facing All-In 유지
  
  모든 플레이어 대응 완료:
    → 로그: "{actor} CALL (Cover) → SHOWDOWN"
    → 올인 쇼다운 모드 (step 8)
```

### 8.3 SHORT ALL-IN (숏콜)

**커런트 베팅보다 적은 금액으로 올인하는 경우.**

```
입력: 숏콜 칩 금액 (AllInKeypad에서 입력)

처리:
  1. 새로 추가할 칩 = chips - 이전 커밋먼트
  2. shortCallTotalCommitment = chips (본인의 총 올인 금액)
  3. 리펀드 계산:
     if (lastAggressor 있고, currentMaxBet > shortCallTotalCommitment):
       refund = currentMaxBet - shortCallTotalCommitment
       → 이전 어그레서에게 차액 반환
  4. newPot = currentPot + 새 칩 - 리펀드
  5. actor를 allInResponders + allInPlayers에 추가

다음 판단: CALL (Cover)와 동일한 멀티웨이 체크
```

### 8.4 RAISE (일반 레이즈)

```
처리:
  Facing All-In 상태에서 벗어나지 않고 BettingControl 모달 열기
  기본 레이즈 금액 = currentBetBB × 2
  → 이후 confirmAction('Raise', amount)로 처리됨 (일반 베팅과 동일)
```

### 8.5 RE-JAM (리잼 올인)

**상대 올인보다 더 큰 금액으로 올인하는 경우.**

```
입력: 리잼 칩 금액 (AllInKeypad에서 입력)

처리:
  1. 새로 추가할 칩 = chips - 이전 커밋먼트
  2. newPot = currentPot + 새 칩
  3. currentBetBB = 리잼 금액으로 업데이트 (베팅 레벨 상승)
  4. lastAggressor = actor

  이전 올인 어그레서 처리:
    이전 어그레서 → responders에 추가
    이전 커버 콜러들은 responders에서 제거 (새 레이즈에 대응 필요)
    → allInOnlyResponders만 유지 + 이전 어그레서 추가

  5. allInAggressor = actor (새 어그레서)
  6. actor를 allInPlayers에 추가

다음 판단:
  행동 가능한 플레이어 0명 → 올인 쇼다운 (step 8)
  행동 가능한 플레이어 있음 → Facing All-In 유지, 다음 플레이어에게 전달
```

### 8.6 멀티웨이 올인의 "대응 완료" 판단 로직

이 부분이 가장 복잡함. 누가 "아직 대응 안 했는가"를 판단하는 기준:

```
대응 불필요한(행동 불가) 플레이어 목록:
  = allInResponders (이미 대응한 사람)
  + allInPlayers (올인해서 더 이상 행동 불가)
  + allInAggressor (올인 공격자)
  + 폴드한 플레이어

대응이 필요한 플레이어:
  = 활성 플레이어 - 위의 모든 목록

이 목록이 비면 → 모두 대응 완료 → 쇼다운 또는 다음 스트릿
```

> **핵심 엣지케이스**: 리잼이 발생하면 이전에 "CALL (Cover)"로 대응한 커버 콜러는 **다시 대응해야** 함. 그래서 리잼 시 responders를 리셋하되, 올인 플레이어만 남기는 것.

---

## 9. 올인 & 쇼다운 위저드

프리플랍에서 **이미 올인 + 콜이 확정된 상황**을 빠르게 기록하는 단축 기능.

### 9.1 트리거 조건

```
프리플랍(step 0)에서만 "올인 & 쇼다운 (보드 바로 입력)" 버튼 표시
```

### 9.2 위저드 입력

```
1. 올인 플레이어 (Aggressor) 선택 — 서바이버 중 택1
2. 콜 플레이어 (Caller) 선택 — Aggressor 제외한 서바이버 중 택1
3. 유효 스택 (Effective Stack) — 선택사항, 칩 단위 입력
```

### 9.3 위저드 확인 (confirmShowdownWizard)

```
1. 로그 2줄 추가:
   "{aggressor} ALL-IN {stack}"
   "{caller} CALL {stack} (Showdown)"
2. showdownHands에 히어로 카드 설정
3. isAllInShowdownMode = true
4. step = 8 (보드 카드 직접 입력 모드)
5. currentActor = null
```

### 9.4 올인 쇼다운 보드 입력 (step 8)

```
보드 카드를 0장부터 5장까지 직접 입력
5장 완성되면 "상대방 핸드 입력하기" 버튼 활성화
→ step = 7 (쇼다운 레코더)로 전환
→ isAllInShowdownMode = false
```

---

## 10. 쇼다운 & 승자 판정

### 10.1 쇼다운 진행 순서

```
1. 서바이버(폴드하지 않은 플레이어) 목록 생성
2. 히어로 카드는 자동으로 showdownHands에 포함
3. 나머지 서바이버를 순서대로 순회하며:
   - 각 플레이어의 홀카드 2장 입력 OR
   - Muck 선택 (카드 공개 거부)
4. 모든 서바이버의 핸드가 입력되면 자동으로 승자 판정
```

### 10.2 승자 판정 알고리즘 (determineWinner)

```
입력: showdownHands (각 포지션 → [카드2장] 또는 'Muck'), board

1. 실제 카드가 있는 플레이어만 필터 (Muck 제외)
   playersWithHands = 서바이버 중 카드가 [Card, Card] 형태인 플레이어

2. 카드 보유 플레이어 0명 → 승자 없음 (빈 배열)

3. 카드 보유 플레이어 1명 → 해당 플레이어가 자동 승자
   (나머지 전원 Muck)
   winningHandDesc = "상대방 Muck"

4. 카드 보유 플레이어 2명 이상 → pokersolver로 평가
   각 플레이어: fullHand = 홀카드 2장 + 보드 5장 = 7장
   PokerHand.solve(fullHand) → 핸드 랭크 계산
   PokerHand.winners(solvedHands) → 승자(들) 반환

5. 쵸핑(Chop) 처리:
   winners 배열에 여러 핸드가 포함될 수 있음
   → 해당하는 모든 플레이어가 공동 승자
   → 중복 제거 (Set)

6. winningHandDesc = winners[0].descr
   예: "Two Pair, Aces and Kings", "Flush, Ace High"
```

### 10.3 쇼다운 자동 트리거

```
useEffect로 감지:
  step === 7 (쇼다운 모드)
  AND showdownTargetPlayer === undefined (모든 플레이어 핸드 입력 완료)
  AND winners.length === 0 (아직 승자 미판정)
  → determineWinner() 자동 호출
```

---

## 11. 핸드 종료 분기 총정리

핸드가 끝나는 모든 경우의 수.

### 11.1 폴드아웃 (서바이버 1명)

```
트리거: 액션 후 서바이버가 1명 이하
발생 시점: 프리플랍, 플랍, 턴, 리버 어느 스트릿이든
UI: "WINNER" + 서바이버 포지션 + "상대방 전원 폴드" + 팟 표시
→ "기록 저장 및 다음 핸드" 버튼
```

### 11.2 먹을 (Walk)

```
트리거: 프리플랍에서 SB를 포함한 모든 플레이어가 폴드
결과: BB가 자동 승자
※ 코드상 별도 처리 없이 폴드아웃 로직으로 자동 처리됨
```

### 11.3 일반 쇼다운 (리버까지 진행)

```
트리거: 리버 액션 라운드 완료
  step 6 → step 7 (쇼다운 레코더)
  → 각 서바이버 핸드 입력/Muck
  → pokersolver로 승자 판정
```

### 11.4 올인 쇼다운 (올인 후 보드 런아웃)

```
트리거: 모든 서바이버가 올인하거나 올인에 대응 완료
  → step 8 (보드 5장 직접 입력)
  → 5장 완성 후 step 7 (쇼다운 레코더)
  → 핸드 입력/Muck → 승자 판정
```

### 11.5 올인 & 쇼다운 위저드

```
트리거: 프리플랍에서 위저드 버튼 사용
  → 올인/콜 로그 즉시 생성
  → step 8 (보드 5장 직접 입력)
  → step 7 (쇼다운 레코더)
  → 승자 판정
```

---

## 12. Undo 시스템

### 12.1 스냅샷 저장 (saveSnapshot)

```
타이밍: 모든 상태 변경 액션 직전에 호출
  - confirmAction (Fold/Check/Call/Bet/Raise)
  - handleAllInConfirm (Standard All-In)
  - handleAllInResponse의 각 케이스 (Fold/Call/ShortCall/ReJam)
  - confirmShowdownWizard (위저드 확인)
  - AllInKeypad 인라인 확인

저장 대상 (HistoryState):
  step, myHand, board, logs, currentBetBB,
  foldedPlayers, activePlayers, currentActor, selectedPlayer,
  currentPot, playerCommitments,
  isFacingAllIn, allInAggressor, allInResponders, allInPlayers,
  isAllInShowdownMode, isBettingMode, isAllInMode, allInChips,
  lastAggressor, streetFirstActor, streetActionTaken,
  showdownHands, winners

총 25개 상태 필드를 깊은 복사(deep copy)하여 스택에 push
```

### 12.2 Undo 실행 (handleUndoAction)

```
1. historyStack이 비어있으면 무시
2. 스택의 마지막 상태(가장 최근 스냅샷)를 pop
3. 모든 25개 상태 필드를 해당 스냅샷으로 복원
4. allInPlayers, allInResponders는 Ref도 함께 업데이트
```

> **새 앱에서의 개선**: HandState 객체 하나만 교체하면 됨. events 배열에서 마지막 이벤트를 제거하는 것으로 Undo 구현 가능.

---

## 13. 핸드 저장 & 초기화

### 13.1 저장 데이터 (saveAndNext → onSaveHand)

```typescript
{
  handNum: number,
  myPos: string,                              // 히어로 포지션
  myHand: string[],                           // 홀카드 2장
  board: string[],                            // 보드 0~5장
  logs: ActionLog[],                          // 텍스트 액션 로그 전체
  winners: string[],                          // 승자 포지션 배열
  potSize: number,                            // 최종 팟 (칩)
  showdownHands: Record<string, string[] | 'Muck'>,  // 쇼다운 핸드
  remainingStack?: number,                    // 히어로 남은 스택
  totalPlayers?: number,                      // 토너먼트 총 인원
  remainingPlayers?: number,                  // 토너먼트 남은 인원
}
```

### 13.2 승자 결정 규칙

```
if (winners 배열이 비어있지 않음) → 쇼다운에서 결정된 승자 사용
else if (서바이버 1명) → 해당 서바이버가 승자
else → 빈 배열 (이론적으로 발생하면 안 됨)
```

### 13.3 다음 핸드 초기화

```
리셋되는 것:
  handNum += 1 (자동 증가)
  step = 0
  myHand = [], board = []
  activePlayers = activeSeats 복사 (테이블 구성 유지)
  foldedPlayers = []
  currentActor = null
  logs = []
  currentBetBB = 1 (프리플랍 기본)
  currentPot = SB + BB + ante (초기팟 재계산)
  playerCommitments = {}
  showdownHands = {}, winners = []
  모든 올인 관련 상태 리셋
  historyStack은 암묵적으로 리셋 (새 컴포넌트 상태)
  showTableSetup = true (테이블 설정부터 다시 시작)

유지되는 것:
  remainingStack, totalPlayers, remainingPlayers (메타데이터)
  → 같은 세션 내에서는 보통 유지됨
  tableType (9max/6max)
  myPos (히어로 포지션) — 단, 테이블 설정에서 변경 가능
```

---

## 14. BB 옵션 & 특수 케이스

### 14.1 BB 옵션 (Big Blind Option)

```
조건:
  step === 0 (프리플랍)
  AND currentActor === 'BB'
  AND currentBetBB === 1 (아무도 레이즈 안 함, 림프팟)

이때 BB는:
  CHECK 가능 (Call이 아님!) → 프리플랍 종료, 플랍으로
  RAISE 가능 → 새 베팅 레벨 설정, 다른 플레이어들 다시 대응

일반 상황 (레이즈가 있었을 때):
  BB는 CALL (이미 커밋한 BB 금액과의 차액) 또는 FOLD 또는 RAISE
```

### 14.2 SB의 프리플랍 커밋먼트

```
SB는 프리플랍에서 이미 SB 금액을 커밋함.
콜할 때: 추가 금액 = currentBet - SB금액 (차액만)

예: SB=100, BB=200, 레이즈 to 600
  SB 콜 시: 추가 칩 = 600 - 100 = 500
  BB 콜 시: 추가 칩 = 600 - 200 = 400
```

### 14.3 BB Ante 시스템 (오프라인)

```
BB가 자기 블라인드(BB) + 앤티를 모두 납부
initialPot = SB + BB + ante
BB의 초기 커밋먼트 = BB + ante

※ 앤티는 강제 베팅이지만 콜 금액 계산에는 포함되지 않음
  (앤티는 팟에만 기여, 베팅 레벨과 무관)
```

### 14.4 Per-Person Ante 시스템 (온라인)

```
각 플레이어가 개별적으로 앤티 납부
initialPot = SB + BB + (ante × playerCount)

※ 커밋먼트에는 앤티가 포함되지 않음 (베팅 추적과 별개)
  SB 커밋먼트 = SB만
  BB 커밋먼트 = BB만
```

---

## 15. UI 상태 흐름 (Step 시스템)

### 15.1 Step 값과 화면 매핑

```
step 값 → 표시되는 UI 컴포넌트

showTableSetup = true → PokerTableSelector (테이블 설정)

step 0, myHand.length < 2 → CardKeypad (홀카드 입력)
step 0, myHand.length = 2 → ActionPad (프리플랍 액션)

step 1 → CardKeypad (플랍 3장 입력)
step 2 → ActionPad (플랍 액션)

step 3 → CardKeypad (턴 1장 입력)
step 4 → ActionPad (턴 액션)

step 5 → CardKeypad (리버 1장 입력)
step 6 → ActionPad (리버 액션)

step 7 → ShowdownRecorder (쇼다운)
step 8 → AllInShowdownBoardInput (올인 보드 런아웃)
```

### 15.2 판별 공식

```typescript
// 실제 코드의 렌더링 분기
step === 8 ? AllInShowdownBoardInput()    // 올인 런아웃
: step === 7 ? ShowdownRecorder()          // 쇼다운
: myHand.length < 2 ? CardKeypad()         // 홀카드 아직
: step % 2 === 0 ? ActionPad()             // 짝수 = 액션 스트릿
: CardKeypad()                              // 홀수 = 카드 입력
```

### 15.3 ActionPad 내부 분기

```
서바이버 1명 → 승자 화면 ("상대방 전원 폴드")
리버 완료 (step 6, streetActionTaken, !currentActor) → "쇼다운으로" 버튼
isFacingAllIn → 올인 대응 5버튼 (Fold/Call/Short/Raise/ReJam)
그 외 → 일반 4버튼 (Fold/Check or Call/Bet or Raise/All-In)
        + 프리플랍이면 "올인 & 쇼다운" 위저드 버튼 추가
```

### 15.4 플레이어 정렬 순서 (ActionPad 내)

```
프리플랍: BB 다음부터 시작하여 순환
  rotated = [...activePlayers.slice(bbIdx+1), ...activePlayers.slice(0, bbIdx+1)]
  → UTG, HJ, CO, BTN, SB, BB 순

포스트플랍: BTN 다음부터 시작하여 순환
  rotated = [...activePlayers.slice(btnIdx+1), ...activePlayers.slice(0, btnIdx+1)]
  → SB, BB, UTG, HJ, CO, BTN 순
```

---

## 부록: 새 앱에서의 로직 매핑

| 기존 위치 | 새 앱 위치 | 비고 |
|-----------|-----------|------|
| 포지션 매핑 (13~75줄) | `domain/poker/position.ts` | 거의 그대로 |
| 초기 팟/커밋먼트 (255~273줄) | `domain/poker/pot.ts` | 구조화 |
| confirmAction (319~443줄) | `domain/hand-state/actions.ts` | 이벤트 생성 추가 |
| 라운드 종료 판정 (396~433줄) | `domain/hand-state/machine.ts` | 순수 함수화 |
| 스트릿 전환 (445~498줄) | `domain/poker/street.ts` | 분리 |
| 올인 처리 (853~969줄) | `domain/hand-state/actions.ts` | 통합 |
| 올인 대응 (972~1392줄) | `domain/hand-state/actions.ts` | 통합, 중복 제거 |
| Undo (1131~1197줄) | `domain/hand-state/snapshot.ts` | HandState 단일 교체 |
| 승자 판정 (1434~1481줄) | `domain/poker/hand-evaluator.ts` | pokersolver 래퍼 |
| saveAndNext (500~539줄) | `store/recorder.store.ts` + API | 분리 |
