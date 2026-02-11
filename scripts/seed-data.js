const BASE_URL = 'http://localhost:3000/api';

async function seed() {
  console.log('🎰 더미 데이터 생성 시작...\n');

  // 1. 토너먼트 생성
  console.log('📍 토너먼트 생성 중...');

  const tournament1 = await fetch(`${BASE_URL}/tournaments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'WPT Korea 2026 메인이벤트',
      tableType: 9,
      isOnline: false
    })
  }).then(r => r.json());
  console.log(`  ✓ ${tournament1.name} (ID: ${tournament1.id})`);

  const tournament2 = await fetch(`${BASE_URL}/tournaments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '금요 하이롤러 $500',
      tableType: 6,
      isOnline: false
    })
  }).then(r => r.json());
  console.log(`  ✓ ${tournament2.name} (ID: ${tournament2.id})`);

  // 2. 레벨 생성
  console.log('\n📍 레벨 생성 중...');

  const levels1 = [];
  const blindStructure = [
    { label: 'Lv.1', sb: 100, bb: 200, ante: 0 },
    { label: 'Lv.2', sb: 150, bb: 300, ante: 0 },
    { label: 'Lv.3', sb: 200, bb: 400, ante: 50 },
    { label: 'Lv.4', sb: 300, bb: 600, ante: 75 },
    { label: 'Lv.5', sb: 400, bb: 800, ante: 100 },
  ];

  for (const blind of blindStructure) {
    const level = await fetch(`${BASE_URL}/levels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: tournament1.id,
        ...blind,
        anteMode: 'bb_ante'
      })
    }).then(r => r.json());
    levels1.push(level);
    console.log(`  ✓ ${level.label} (${level.sb}/${level.bb}, ante ${level.ante})`);
  }

  // Tournament 2 레벨
  const level2 = await fetch(`${BASE_URL}/levels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tournamentId: tournament2.id,
      label: 'Lv.8',
      sb: 1000,
      bb: 2000,
      ante: 200,
      anteMode: 'bb_ante'
    })
  }).then(r => r.json());
  console.log(`  ✓ ${level2.label} (${level2.sb}/${level2.bb}, ante ${level2.ante})`);

  // 3. 핸드 생성 (Tournament 1, Level 3)
  console.log('\n📍 핸드 히스토리 생성 중...');
  const targetLevel = levels1[2]; // Lv.3 (200/400/50)

  // Hand 1: BTN에서 AKo로 3벳 후 플랍에서 c-bet, 상대 폴드 (승리)
  const hand1 = {
    tournamentId: tournament1.id,
    levelId: targetLevel.id,
    handNumber: 1,
    heroPosition: 'BTN',
    heroCards: ['As', 'Kh'],
    board: ['Jd', '7s', '3c'],
    winners: ['BTN'],
    finalPot: 8500,
    finalPotBB: 21.25,
    result: 'win',
    playerCount: 6,
    remainingStack: 28500,
    events: [
      { type: 'hand_start', handNumber: 1, tableType: 9, playerCount: 6, blinds: { sb: 200, bb: 400, ante: 50, anteMode: 'bb_ante' }, heroPosition: 'BTN', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'UTG', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: 25000, isHero: true }
      ]},
      { type: 'hole_cards', cards: ['As', 'Kh'] },
      { type: 'action', street: 'preflop', player: 'UTG', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'raise', amount: 900, amountBB: 2.25, potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'raise', amount: 2400, amountBB: 6, potAfter: 4200, potAfterBB: 10.5 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 4200, potAfterBB: 10.5 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'fold', potAfter: 4200, potAfterBB: 10.5 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'call', amount: 1500, amountBB: 3.75, potAfter: 5700, potAfterBB: 14.25 },
      { type: 'street', street: 'flop', cards: ['Jd', '7s', '3c'] },
      { type: 'action', street: 'flop', player: 'HJ', action: 'check', potAfter: 5700, potAfterBB: 14.25 },
      { type: 'action', street: 'flop', player: 'BTN', action: 'bet', amount: 2800, amountBB: 7, potAfter: 8500, potAfterBB: 21.25 },
      { type: 'action', street: 'flop', player: 'HJ', action: 'fold', potAfter: 8500, potAfterBB: 21.25 },
      { type: 'pot_awarded', winners: ['BTN'], amount: 8500, amountBB: 21.25, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hand1)
  });
  console.log('  ✓ Hand #1: BTN AKo 3벳 → 플랍 c-bet → 승리 (+21.25bb)');

  // Hand 2: BB에서 QQ로 프리플랍 올인 콜 → 쇼다운 승리
  const hand2 = {
    tournamentId: tournament1.id,
    levelId: targetLevel.id,
    handNumber: 2,
    heroPosition: 'BB',
    heroCards: ['Qh', 'Qs'],
    board: ['Kd', '7c', '2s', '9h', '3d'],
    winners: ['BB'],
    finalPot: 25400,
    finalPotBB: 63.5,
    result: 'win',
    playerCount: 6,
    remainingStack: 52300,
    events: [
      { type: 'hand_start', handNumber: 2, tableType: 9, playerCount: 6, blinds: { sb: 200, bb: 400, ante: 50, anteMode: 'bb_ante' }, heroPosition: 'BB', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: 28500, isHero: true },
        { position: 'UTG', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['Qh', 'Qs'] },
      { type: 'action', street: 'preflop', player: 'UTG', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 900, amountBB: 2.25, potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'allin', amount: 12000, amountBB: 30, isAllin: true, allinSubtype: 'rejam', potAfter: 13800, potAfterBB: 34.5 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 13800, potAfterBB: 34.5 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'call', amount: 11600, amountBB: 29, potAfter: 25400, potAfterBB: 63.5 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 25400, potAfterBB: 63.5 },
      { type: 'street', street: 'flop', cards: ['Kd', '7c', '2s'] },
      { type: 'street', street: 'turn', cards: ['9h'] },
      { type: 'street', street: 'river', cards: ['3d'] },
      { type: 'showdown', hands: { BTN: { cards: ['Ah', 'Kh'], handRank: 'Pair of Kings' }, BB: { cards: ['Qh', 'Qs'], handRank: 'Pair of Queens' } }},
      { type: 'pot_awarded', winners: ['BB'], amount: 25400, amountBB: 63.5, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hand2)
  });
  console.log('  ✓ Hand #2: BB QQ 프리플랍 올인 콜 → 쇼다운 승리 (+63.5bb)');

  // Hand 3: CO에서 JTs로 스틸 시도 → BB 3벳에 폴드 (패배)
  const hand3 = {
    tournamentId: tournament1.id,
    levelId: targetLevel.id,
    handNumber: 3,
    heroPosition: 'CO',
    heroCards: ['Jh', 'Th'],
    board: null,
    winners: ['BB'],
    finalPot: 4200,
    finalPotBB: 10.5,
    result: 'fold',
    playerCount: 6,
    remainingStack: 51400,
    events: [
      { type: 'hand_start', handNumber: 3, tableType: 9, playerCount: 6, blinds: { sb: 200, bb: 400, ante: 50, anteMode: 'bb_ante' }, heroPosition: 'CO', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'UTG', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: 52300, isHero: true },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['Jh', 'Th'] },
      { type: 'action', street: 'preflop', player: 'UTG', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 900, amountBB: 2.25, potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'fold', potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'raise', amount: 2400, amountBB: 6, potAfter: 4200, potAfterBB: 10.5 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 4200, potAfterBB: 10.5 },
      { type: 'pot_awarded', winners: ['BB'], amount: 4200, amountBB: 10.5, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hand3)
  });
  console.log('  ✓ Hand #3: CO JTs 스틸 → BB 3벳에 폴드 (-2.25bb)');

  // Hand 4: SB에서 A5s로 콜 → 리버 넛 플러시 완성 승리
  const hand4 = {
    tournamentId: tournament1.id,
    levelId: targetLevel.id,
    handNumber: 4,
    heroPosition: 'SB',
    heroCards: ['Ac', '5c'],
    board: ['Kc', '9c', '2d', 'Jh', '4c'],
    winners: ['SB'],
    finalPot: 50700,
    finalPotBB: 126.75,
    result: 'win',
    playerCount: 6,
    remainingStack: 98100,
    events: [
      { type: 'hand_start', handNumber: 4, tableType: 9, playerCount: 6, blinds: { sb: 200, bb: 400, ante: 50, anteMode: 'bb_ante' }, heroPosition: 'SB', players: [
        { position: 'SB', stack: 51400, isHero: true },
        { position: 'BB', stack: null, isHero: false },
        { position: 'UTG', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['Ac', '5c'] },
      { type: 'action', street: 'preflop', player: 'UTG', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'call', amount: 400, amountBB: 1, potAfter: 1300, potAfterBB: 3.25 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 1300, potAfterBB: 3.25 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'fold', potAfter: 1300, potAfterBB: 3.25 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'call', amount: 200, amountBB: 0.5, potAfter: 1500, potAfterBB: 3.75 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'check', potAfter: 1500, potAfterBB: 3.75 },
      { type: 'street', street: 'flop', cards: ['Kc', '9c', '2d'] },
      { type: 'action', street: 'flop', player: 'SB', action: 'check', potAfter: 1500, potAfterBB: 3.75 },
      { type: 'action', street: 'flop', player: 'BB', action: 'check', potAfter: 1500, potAfterBB: 3.75 },
      { type: 'action', street: 'flop', player: 'HJ', action: 'bet', amount: 800, amountBB: 2, potAfter: 2300, potAfterBB: 5.75 },
      { type: 'action', street: 'flop', player: 'SB', action: 'call', amount: 800, amountBB: 2, potAfter: 3100, potAfterBB: 7.75 },
      { type: 'action', street: 'flop', player: 'BB', action: 'call', amount: 800, amountBB: 2, potAfter: 3900, potAfterBB: 9.75 },
      { type: 'street', street: 'turn', cards: ['Jh'] },
      { type: 'action', street: 'turn', player: 'SB', action: 'check', potAfter: 3900, potAfterBB: 9.75 },
      { type: 'action', street: 'turn', player: 'BB', action: 'check', potAfter: 3900, potAfterBB: 9.75 },
      { type: 'action', street: 'turn', player: 'HJ', action: 'bet', amount: 2400, amountBB: 6, potAfter: 6300, potAfterBB: 15.75 },
      { type: 'action', street: 'turn', player: 'SB', action: 'call', amount: 2400, amountBB: 6, potAfter: 8700, potAfterBB: 21.75 },
      { type: 'action', street: 'turn', player: 'BB', action: 'raise', amount: 7200, amountBB: 18, potAfter: 15900, potAfterBB: 39.75 },
      { type: 'action', street: 'turn', player: 'HJ', action: 'fold', potAfter: 15900, potAfterBB: 39.75 },
      { type: 'action', street: 'turn', player: 'SB', action: 'call', amount: 4800, amountBB: 12, potAfter: 20700, potAfterBB: 51.75 },
      { type: 'street', street: 'river', cards: ['4c'] },
      { type: 'action', street: 'river', player: 'SB', action: 'check', potAfter: 20700, potAfterBB: 51.75 },
      { type: 'action', street: 'river', player: 'BB', action: 'allin', amount: 15000, amountBB: 37.5, isAllin: true, potAfter: 35700, potAfterBB: 89.25 },
      { type: 'action', street: 'river', player: 'SB', action: 'call', amount: 15000, amountBB: 37.5, potAfter: 50700, potAfterBB: 126.75 },
      { type: 'showdown', hands: { SB: { cards: ['Ac', '5c'], handRank: 'Flush, Ace high' }, BB: { cards: ['Qc', '8c'], handRank: 'Flush, King high' } }},
      { type: 'pot_awarded', winners: ['SB'], amount: 50700, amountBB: 126.75, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hand4)
  });
  console.log('  ✓ Hand #4: SB A5cc 플러시 드로 → 리버 넛 플러시 (+126.75bb)');

  // Hand 5: BB에서 72o로 먹을 (Walk)
  const hand5 = {
    tournamentId: tournament1.id,
    levelId: targetLevel.id,
    handNumber: 5,
    heroPosition: 'BB',
    heroCards: ['7d', '2c'],
    board: null,
    winners: ['BB'],
    finalPot: 900,
    finalPotBB: 2.25,
    result: 'win',
    playerCount: 6,
    remainingStack: 99000,
    events: [
      { type: 'hand_start', handNumber: 5, tableType: 9, playerCount: 6, blinds: { sb: 200, bb: 400, ante: 50, anteMode: 'bb_ante' }, heroPosition: 'BB', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: 98100, isHero: true },
        { position: 'UTG', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['7d', '2c'] },
      { type: 'action', street: 'preflop', player: 'UTG', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'pot_awarded', winners: ['BB'], amount: 900, amountBB: 2.25, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hand5)
  });
  console.log('  ✓ Hand #5: BB 72o 먹을 (Walk) (+2.25bb)');

  // Hand 6: Tournament 2 - 하이롤러 손 (패배)
  const hand6 = {
    tournamentId: tournament2.id,
    levelId: level2.id,
    handNumber: 1,
    heroPosition: 'BTN',
    heroCards: ['Ah', 'Qh'],
    board: ['Ks', 'Qd', '8c', '2h', 'Kd'],
    winners: ['BB'],
    finalPot: 45800,
    finalPotBB: 22.9,
    result: 'lose',
    playerCount: 4,
    remainingStack: 32000,
    events: [
      { type: 'hand_start', handNumber: 1, tableType: 6, playerCount: 4, blinds: { sb: 1000, bb: 2000, ante: 200, anteMode: 'bb_ante' }, heroPosition: 'BTN', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: 54000, isHero: true }
      ]},
      { type: 'hole_cards', cards: ['Ah', 'Qh'] },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 3800, potAfterBB: 1.9 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'raise', amount: 4500, amountBB: 2.25, potAfter: 8300, potAfterBB: 4.15 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 8300, potAfterBB: 4.15 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'call', amount: 2500, amountBB: 1.25, potAfter: 10800, potAfterBB: 5.4 },
      { type: 'street', street: 'flop', cards: ['Ks', 'Qd', '8c'] },
      { type: 'action', street: 'flop', player: 'BB', action: 'check', potAfter: 10800, potAfterBB: 5.4 },
      { type: 'action', street: 'flop', player: 'BTN', action: 'bet', amount: 5500, amountBB: 2.75, potAfter: 16300, potAfterBB: 8.15 },
      { type: 'action', street: 'flop', player: 'BB', action: 'call', amount: 5500, amountBB: 2.75, potAfter: 21800, potAfterBB: 10.9 },
      { type: 'street', street: 'turn', cards: ['2h'] },
      { type: 'action', street: 'turn', player: 'BB', action: 'check', potAfter: 21800, potAfterBB: 10.9 },
      { type: 'action', street: 'turn', player: 'BTN', action: 'bet', amount: 12000, amountBB: 6, potAfter: 33800, potAfterBB: 16.9 },
      { type: 'action', street: 'turn', player: 'BB', action: 'call', amount: 12000, amountBB: 6, potAfter: 45800, potAfterBB: 22.9 },
      { type: 'street', street: 'river', cards: ['Kd'] },
      { type: 'action', street: 'river', player: 'BB', action: 'allin', amount: 28000, amountBB: 14, isAllin: true, potAfter: 73800, potAfterBB: 36.9 },
      { type: 'action', street: 'river', player: 'BTN', action: 'fold', potAfter: 73800, potAfterBB: 36.9 },
      { type: 'pot_awarded', winners: ['BB'], amount: 73800, amountBB: 36.9, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hand6)
  });
  console.log('  ✓ Hand #6 (하이롤러): BTN AQhh 리버 폴드 (-22bb)');

  console.log('\n✅ 더미 데이터 생성 완료!');
  console.log('\n📊 요약:');
  console.log('   토너먼트: 2개');
  console.log('   레벨: 6개');
  console.log('   핸드: 6개 (승리 4, 패배 1, 폴드 1)');
  console.log('\n🔗 http://localhost:3000 에서 확인하세요!');
}

seed().catch(console.error);
