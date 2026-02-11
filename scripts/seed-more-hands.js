const BASE_URL = 'http://localhost:3000/api';

async function seedMoreHands() {
  console.log('🎰 추가 핸드 데이터 생성 시작...\n');

  // 기존 토너먼트/레벨 조회
  const tournaments = await fetch(`${BASE_URL}/tournaments`).then(r => r.json());
  const tournament = tournaments.find(t => t.name.includes('WPT'));

  if (!tournament) {
    console.log('❌ 토너먼트를 찾을 수 없습니다. 먼저 seed-data.js를 실행하세요.');
    return;
  }

  const levels = await fetch(`${BASE_URL}/levels?tournamentId=${tournament.id}`).then(r => r.json());
  const level3 = levels.find(l => l.label === 'Lv.3');
  const level4 = levels.find(l => l.label === 'Lv.4');
  const level5 = levels.find(l => l.label === 'Lv.5');

  console.log(`📍 토너먼트: ${tournament.name}`);
  console.log(`📍 레벨: ${level3.label}, ${level4.label}, ${level5.label}\n`);

  // Hand 7: 쇼다운 패배 - 셋 vs 플러시 (Lv.4)
  const hand7 = {
    tournamentId: tournament.id,
    levelId: level4.id,
    handNumber: 7,
    heroPosition: 'CO',
    heroCards: ['9s', '9d'],
    board: ['9h', '6c', '4c', '2c', 'Jc'],
    winners: ['BTN'],
    finalPot: 42000,
    finalPotBB: 70,
    result: 'lose',
    playerCount: 5,
    remainingStack: 45000,
    events: [
      { type: 'hand_start', handNumber: 7, tableType: 9, playerCount: 5, blinds: { sb: 300, bb: 600, ante: 75, anteMode: 'bb_ante' }, heroPosition: 'CO', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: 66000, isHero: true },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['9s', '9d'] },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'fold', potAfter: 1275, potAfterBB: 2.1 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 1400, amountBB: 2.3, potAfter: 2675, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'call', amount: 1400, amountBB: 2.3, potAfter: 4075, potAfterBB: 6.8 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 4075, potAfterBB: 6.8 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'fold', potAfter: 4075, potAfterBB: 6.8 },
      { type: 'street', street: 'flop', cards: ['9h', '6c', '4c'] },
      { type: 'action', street: 'flop', player: 'CO', action: 'bet', amount: 2000, amountBB: 3.3, potAfter: 6075, potAfterBB: 10.1 },
      { type: 'action', street: 'flop', player: 'BTN', action: 'call', amount: 2000, amountBB: 3.3, potAfter: 8075, potAfterBB: 13.5 },
      { type: 'street', street: 'turn', cards: ['2c'] },
      { type: 'action', street: 'turn', player: 'CO', action: 'bet', amount: 5000, amountBB: 8.3, potAfter: 13075, potAfterBB: 21.8 },
      { type: 'action', street: 'turn', player: 'BTN', action: 'call', amount: 5000, amountBB: 8.3, potAfter: 18075, potAfterBB: 30.1 },
      { type: 'street', street: 'river', cards: ['Jc'] },
      { type: 'action', street: 'river', player: 'CO', action: 'bet', amount: 12000, amountBB: 20, potAfter: 30075, potAfterBB: 50.1 },
      { type: 'action', street: 'river', player: 'BTN', action: 'raise', amount: 36000, amountBB: 60, potAfter: 66075, potAfterBB: 110.1 },
      { type: 'action', street: 'river', player: 'CO', action: 'call', amount: 24000, amountBB: 40, potAfter: 90075, potAfterBB: 150.1 },
      { type: 'showdown', hands: { CO: { cards: ['9s', '9d'], handRank: 'Three of a Kind, Nines' }, BTN: { cards: ['Ac', 'Tc'], handRank: 'Flush, Ace high' } }},
      { type: 'pot_awarded', winners: ['BTN'], amount: 90075, amountBB: 150.1, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand7) });
  console.log('  ✓ Hand #7: CO 99 셋 vs BTN 넛플러시 → 쇼다운 패배 (-70bb)');

  // Hand 8: 찹 (Chop) - 보드 스트레이트
  const hand8 = {
    tournamentId: tournament.id,
    levelId: level4.id,
    handNumber: 8,
    heroPosition: 'BB',
    heroCards: ['Kd', 'Qc'],
    board: ['As', 'Ks', 'Qh', 'Jd', 'Tc'],
    winners: ['BB', 'CO'],
    finalPot: 28800,
    finalPotBB: 48,
    result: 'chop',
    playerCount: 5,
    remainingStack: 59400,
    events: [
      { type: 'hand_start', handNumber: 8, tableType: 9, playerCount: 5, blinds: { sb: 300, bb: 600, ante: 75, anteMode: 'bb_ante' }, heroPosition: 'BB', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: 45000, isHero: true },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['Kd', 'Qc'] },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'fold', potAfter: 1275, potAfterBB: 2.1 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 1400, amountBB: 2.3, potAfter: 2675, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'fold', potAfter: 2675, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 2675, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'call', amount: 800, amountBB: 1.3, potAfter: 3475, potAfterBB: 5.8 },
      { type: 'street', street: 'flop', cards: ['As', 'Ks', 'Qh'] },
      { type: 'action', street: 'flop', player: 'BB', action: 'check', potAfter: 3475, potAfterBB: 5.8 },
      { type: 'action', street: 'flop', player: 'CO', action: 'bet', amount: 2200, amountBB: 3.7, potAfter: 5675, potAfterBB: 9.5 },
      { type: 'action', street: 'flop', player: 'BB', action: 'call', amount: 2200, amountBB: 3.7, potAfter: 7875, potAfterBB: 13.1 },
      { type: 'street', street: 'turn', cards: ['Jd'] },
      { type: 'action', street: 'turn', player: 'BB', action: 'check', potAfter: 7875, potAfterBB: 13.1 },
      { type: 'action', street: 'turn', player: 'CO', action: 'bet', amount: 5000, amountBB: 8.3, potAfter: 12875, potAfterBB: 21.5 },
      { type: 'action', street: 'turn', player: 'BB', action: 'call', amount: 5000, amountBB: 8.3, potAfter: 17875, potAfterBB: 29.8 },
      { type: 'street', street: 'river', cards: ['Tc'] },
      { type: 'action', street: 'river', player: 'BB', action: 'check', potAfter: 17875, potAfterBB: 29.8 },
      { type: 'action', street: 'river', player: 'CO', action: 'bet', amount: 10000, amountBB: 16.7, potAfter: 27875, potAfterBB: 46.5 },
      { type: 'action', street: 'river', player: 'BB', action: 'call', amount: 10000, amountBB: 16.7, potAfter: 37875, potAfterBB: 63.1 },
      { type: 'showdown', hands: { BB: { cards: ['Kd', 'Qc'], handRank: 'Straight, Ace high' }, CO: { cards: ['Jh', '9h'], handRank: 'Straight, Ace high' } }},
      { type: 'pot_awarded', winners: ['BB', 'CO'], amount: 37875, amountBB: 63.1, isChop: true }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand8) });
  console.log('  ✓ Hand #8: BB KQ vs CO J9 보드 스트레이트 → 찹 (±0bb)');

  // Hand 9: 블러프 캐치 성공 - 리버 히어로콜
  const hand9 = {
    tournamentId: tournament.id,
    levelId: level4.id,
    handNumber: 9,
    heroPosition: 'BTN',
    heroCards: ['Ah', '8h'],
    board: ['Ad', '7c', '3s', '5d', '2h'],
    winners: ['BTN'],
    finalPot: 52200,
    finalPotBB: 87,
    result: 'win',
    playerCount: 5,
    remainingStack: 85600,
    events: [
      { type: 'hand_start', handNumber: 9, tableType: 9, playerCount: 5, blinds: { sb: 300, bb: 600, ante: 75, anteMode: 'bb_ante' }, heroPosition: 'BTN', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: 59400, isHero: true }
      ]},
      { type: 'hole_cards', cards: ['Ah', '8h'] },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'fold', potAfter: 1275, potAfterBB: 2.1 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 1400, amountBB: 2.3, potAfter: 2675, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'call', amount: 1400, amountBB: 2.3, potAfter: 4075, potAfterBB: 6.8 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 4075, potAfterBB: 6.8 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'fold', potAfter: 4075, potAfterBB: 6.8 },
      { type: 'street', street: 'flop', cards: ['Ad', '7c', '3s'] },
      { type: 'action', street: 'flop', player: 'CO', action: 'bet', amount: 2800, amountBB: 4.7, potAfter: 6875, potAfterBB: 11.5 },
      { type: 'action', street: 'flop', player: 'BTN', action: 'call', amount: 2800, amountBB: 4.7, potAfter: 9675, potAfterBB: 16.1 },
      { type: 'street', street: 'turn', cards: ['5d'] },
      { type: 'action', street: 'turn', player: 'CO', action: 'bet', amount: 6500, amountBB: 10.8, potAfter: 16175, potAfterBB: 27 },
      { type: 'action', street: 'turn', player: 'BTN', action: 'call', amount: 6500, amountBB: 10.8, potAfter: 22675, potAfterBB: 37.8 },
      { type: 'street', street: 'river', cards: ['2h'] },
      { type: 'action', street: 'river', player: 'CO', action: 'allin', amount: 22000, amountBB: 36.7, isAllin: true, potAfter: 44675, potAfterBB: 74.5 },
      { type: 'action', street: 'river', player: 'BTN', action: 'call', amount: 22000, amountBB: 36.7, potAfter: 66675, potAfterBB: 111.1 },
      { type: 'showdown', hands: { BTN: { cards: ['Ah', '8h'], handRank: 'Pair of Aces' }, CO: { cards: ['Kc', 'Qc'], handRank: 'Ace high' } }},
      { type: 'pot_awarded', winners: ['BTN'], amount: 66675, amountBB: 111.1, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand9) });
  console.log('  ✓ Hand #9: BTN A8 블러프 캐치 → 쇼다운 승리 (+87bb)');

  // Hand 10: 멀티웨이 팟 쇼다운 - 3명 (Lv.5)
  const hand10 = {
    tournamentId: tournament.id,
    levelId: level5.id,
    handNumber: 10,
    heroPosition: 'HJ',
    heroCards: ['Th', 'Td'],
    board: ['Ts', '8c', '4h', '6s', '2d'],
    winners: ['HJ'],
    finalPot: 38400,
    finalPotBB: 48,
    result: 'win',
    playerCount: 4,
    remainingStack: 124000,
    events: [
      { type: 'hand_start', handNumber: 10, tableType: 9, playerCount: 4, blinds: { sb: 400, bb: 800, ante: 100, anteMode: 'bb_ante' }, heroPosition: 'HJ', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'HJ', stack: 85600, isHero: true },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['Th', 'Td'] },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'raise', amount: 1800, amountBB: 2.25, potAfter: 3200, potAfterBB: 4 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'call', amount: 1800, amountBB: 2.25, potAfter: 5000, potAfterBB: 6.25 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'call', amount: 1400, amountBB: 1.75, potAfter: 6400, potAfterBB: 8 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'call', amount: 1000, amountBB: 1.25, potAfter: 7400, potAfterBB: 9.25 },
      { type: 'street', street: 'flop', cards: ['Ts', '8c', '4h'] },
      { type: 'action', street: 'flop', player: 'SB', action: 'check', potAfter: 7400, potAfterBB: 9.25 },
      { type: 'action', street: 'flop', player: 'BB', action: 'check', potAfter: 7400, potAfterBB: 9.25 },
      { type: 'action', street: 'flop', player: 'HJ', action: 'bet', amount: 4000, amountBB: 5, potAfter: 11400, potAfterBB: 14.25 },
      { type: 'action', street: 'flop', player: 'BTN', action: 'call', amount: 4000, amountBB: 5, potAfter: 15400, potAfterBB: 19.25 },
      { type: 'action', street: 'flop', player: 'SB', action: 'fold', potAfter: 15400, potAfterBB: 19.25 },
      { type: 'action', street: 'flop', player: 'BB', action: 'call', amount: 4000, amountBB: 5, potAfter: 19400, potAfterBB: 24.25 },
      { type: 'street', street: 'turn', cards: ['6s'] },
      { type: 'action', street: 'turn', player: 'BB', action: 'check', potAfter: 19400, potAfterBB: 24.25 },
      { type: 'action', street: 'turn', player: 'HJ', action: 'bet', amount: 9500, amountBB: 11.9, potAfter: 28900, potAfterBB: 36.1 },
      { type: 'action', street: 'turn', player: 'BTN', action: 'fold', potAfter: 28900, potAfterBB: 36.1 },
      { type: 'action', street: 'turn', player: 'BB', action: 'call', amount: 9500, amountBB: 11.9, potAfter: 38400, potAfterBB: 48 },
      { type: 'street', street: 'river', cards: ['2d'] },
      { type: 'action', street: 'river', player: 'BB', action: 'check', potAfter: 38400, potAfterBB: 48 },
      { type: 'action', street: 'river', player: 'HJ', action: 'allin', amount: 70300, amountBB: 87.9, isAllin: true, potAfter: 108700, potAfterBB: 135.9 },
      { type: 'action', street: 'river', player: 'BB', action: 'call', amount: 35000, amountBB: 43.8, potAfter: 143700, potAfterBB: 179.6 },
      { type: 'showdown', hands: { HJ: { cards: ['Th', 'Td'], handRank: 'Three of a Kind, Tens' }, BB: { cards: ['Ts', '9s'], handRank: 'Pair of Tens' } }},
      { type: 'pot_awarded', winners: ['HJ'], amount: 143700, amountBB: 179.6, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand10) });
  console.log('  ✓ Hand #10: HJ TT 셋 vs BB T9 원페어 → 쇼다운 승리 (+48bb)');

  // Hand 11: 쿨러 핸드 - AA vs KK 프리플랍 올인
  const hand11 = {
    tournamentId: tournament.id,
    levelId: level5.id,
    handNumber: 11,
    heroPosition: 'CO',
    heroCards: ['Ks', 'Kd'],
    board: ['Ac', '7h', '3d', '9s', '5c'],
    winners: ['BTN'],
    finalPot: 171200,
    finalPotBB: 214,
    result: 'lose',
    playerCount: 4,
    remainingStack: 38400,
    events: [
      { type: 'hand_start', handNumber: 11, tableType: 9, playerCount: 4, blinds: { sb: 400, bb: 800, ante: 100, anteMode: 'bb_ante' }, heroPosition: 'CO', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'CO', stack: 124000, isHero: true },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['Ks', 'Kd'] },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 1800, amountBB: 2.25, potAfter: 3200, potAfterBB: 4 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'raise', amount: 5400, amountBB: 6.75, potAfter: 8600, potAfterBB: 10.75 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 8600, potAfterBB: 10.75 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'fold', potAfter: 8600, potAfterBB: 10.75 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 14000, amountBB: 17.5, potAfter: 22600, potAfterBB: 28.25 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'allin', amount: 85000, amountBB: 106.25, isAllin: true, potAfter: 107600, potAfterBB: 134.5 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'call', amount: 71000, amountBB: 88.75, potAfter: 178600, potAfterBB: 223.25 },
      { type: 'street', street: 'flop', cards: ['Ac', '7h', '3d'] },
      { type: 'street', street: 'turn', cards: ['9s'] },
      { type: 'street', street: 'river', cards: ['5c'] },
      { type: 'showdown', hands: { CO: { cards: ['Ks', 'Kd'], handRank: 'Pair of Kings' }, BTN: { cards: ['Ad', 'As'], handRank: 'Three of a Kind, Aces' } }},
      { type: 'pot_awarded', winners: ['BTN'], amount: 178600, amountBB: 223.25, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand11) });
  console.log('  ✓ Hand #11: CO KK vs BTN AA 쿨러 → 쇼다운 패배 (-124bb)');

  // Hand 12: 풀하우스 vs 플러시 승리
  const hand12 = {
    tournamentId: tournament.id,
    levelId: level5.id,
    handNumber: 12,
    heroPosition: 'BB',
    heroCards: ['8d', '8c'],
    board: ['8s', '6h', '6d', 'Kd', '2d'],
    winners: ['BB'],
    finalPot: 76800,
    finalPotBB: 96,
    result: 'win',
    playerCount: 4,
    remainingStack: 115200,
    events: [
      { type: 'hand_start', handNumber: 12, tableType: 9, playerCount: 4, blinds: { sb: 400, bb: 800, ante: 100, anteMode: 'bb_ante' }, heroPosition: 'BB', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: 38400, isHero: true },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['8d', '8c'] },
      { type: 'action', street: 'preflop', player: 'CO', action: 'raise', amount: 1800, amountBB: 2.25, potAfter: 3200, potAfterBB: 4 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'fold', potAfter: 3200, potAfterBB: 4 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 3200, potAfterBB: 4 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'call', amount: 1000, amountBB: 1.25, potAfter: 4200, potAfterBB: 5.25 },
      { type: 'street', street: 'flop', cards: ['8s', '6h', '6d'] },
      { type: 'action', street: 'flop', player: 'BB', action: 'check', potAfter: 4200, potAfterBB: 5.25 },
      { type: 'action', street: 'flop', player: 'CO', action: 'bet', amount: 2800, amountBB: 3.5, potAfter: 7000, potAfterBB: 8.75 },
      { type: 'action', street: 'flop', player: 'BB', action: 'call', amount: 2800, amountBB: 3.5, potAfter: 9800, potAfterBB: 12.25 },
      { type: 'street', street: 'turn', cards: ['Kd'] },
      { type: 'action', street: 'turn', player: 'BB', action: 'check', potAfter: 9800, potAfterBB: 12.25 },
      { type: 'action', street: 'turn', player: 'CO', action: 'bet', amount: 6500, amountBB: 8.1, potAfter: 16300, potAfterBB: 20.4 },
      { type: 'action', street: 'turn', player: 'BB', action: 'call', amount: 6500, amountBB: 8.1, potAfter: 22800, potAfterBB: 28.5 },
      { type: 'street', street: 'river', cards: ['2d'] },
      { type: 'action', street: 'river', player: 'BB', action: 'check', potAfter: 22800, potAfterBB: 28.5 },
      { type: 'action', street: 'river', player: 'CO', action: 'allin', amount: 45000, amountBB: 56.25, isAllin: true, potAfter: 67800, potAfterBB: 84.75 },
      { type: 'action', street: 'river', player: 'BB', action: 'call', amount: 27300, amountBB: 34.1, potAfter: 95100, potAfterBB: 118.9 },
      { type: 'showdown', hands: { BB: { cards: ['8d', '8c'], handRank: 'Full House, Eights full of Sixes' }, CO: { cards: ['Ad', 'Td'], handRank: 'Flush, Ace high' } }},
      { type: 'pot_awarded', winners: ['BB'], amount: 95100, amountBB: 118.9, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand12) });
  console.log('  ✓ Hand #12: BB 88 풀하우스 vs CO 넛플러시 → 쇼다운 승리 (+96bb)');

  // Hand 13: 리버 스트레이트 완성 역전승
  const hand13 = {
    tournamentId: tournament.id,
    levelId: level3.id,
    handNumber: 6,
    heroPosition: 'BTN',
    heroCards: ['7s', '6s'],
    board: ['9c', '8d', '2h', 'Kc', 'Ts'],
    winners: ['BTN'],
    finalPot: 24600,
    finalPotBB: 61.5,
    result: 'win',
    playerCount: 6,
    remainingStack: 111600,
    events: [
      { type: 'hand_start', handNumber: 6, tableType: 9, playerCount: 6, blinds: { sb: 200, bb: 400, ante: 50, anteMode: 'bb_ante' }, heroPosition: 'BTN', players: [
        { position: 'SB', stack: null, isHero: false },
        { position: 'BB', stack: null, isHero: false },
        { position: 'UTG', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: 99000, isHero: true }
      ]},
      { type: 'hole_cards', cards: ['7s', '6s'] },
      { type: 'action', street: 'preflop', player: 'UTG', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'raise', amount: 900, amountBB: 2.25, potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 1800, potAfterBB: 4.5 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'call', amount: 900, amountBB: 2.25, potAfter: 2700, potAfterBB: 6.75 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'fold', potAfter: 2700, potAfterBB: 6.75 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'fold', potAfter: 2700, potAfterBB: 6.75 },
      { type: 'street', street: 'flop', cards: ['9c', '8d', '2h'] },
      { type: 'action', street: 'flop', player: 'HJ', action: 'bet', amount: 1800, amountBB: 4.5, potAfter: 4500, potAfterBB: 11.25 },
      { type: 'action', street: 'flop', player: 'BTN', action: 'call', amount: 1800, amountBB: 4.5, potAfter: 6300, potAfterBB: 15.75 },
      { type: 'street', street: 'turn', cards: ['Kc'] },
      { type: 'action', street: 'turn', player: 'HJ', action: 'bet', amount: 4200, amountBB: 10.5, potAfter: 10500, potAfterBB: 26.25 },
      { type: 'action', street: 'turn', player: 'BTN', action: 'call', amount: 4200, amountBB: 10.5, potAfter: 14700, potAfterBB: 36.75 },
      { type: 'street', street: 'river', cards: ['Ts'] },
      { type: 'action', street: 'river', player: 'HJ', action: 'bet', amount: 7500, amountBB: 18.75, potAfter: 22200, potAfterBB: 55.5 },
      { type: 'action', street: 'river', player: 'BTN', action: 'raise', amount: 22000, amountBB: 55, potAfter: 44200, potAfterBB: 110.5 },
      { type: 'action', street: 'river', player: 'HJ', action: 'call', amount: 14500, amountBB: 36.25, potAfter: 58700, potAfterBB: 146.75 },
      { type: 'showdown', hands: { BTN: { cards: ['7s', '6s'], handRank: 'Straight, Ten high' }, HJ: { cards: ['Kh', 'Qh'], handRank: 'Pair of Kings' } }},
      { type: 'pot_awarded', winners: ['BTN'], amount: 58700, amountBB: 146.75, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand13) });
  console.log('  ✓ Hand #13: BTN 76s 리버 스트레이트 역전 → 쇼다운 승리 (+61.5bb)');

  // Hand 14: 투페어 vs 투페어 킥커 차이 패배
  const hand14 = {
    tournamentId: tournament.id,
    levelId: level3.id,
    handNumber: 14,
    heroPosition: 'SB',
    heroCards: ['As', 'Jd'],
    board: ['Ac', 'Jh', '7s', '4d', 'Tc'],
    winners: ['BB'],
    finalPot: 31200,
    finalPotBB: 78,
    result: 'lose',
    playerCount: 6,
    remainingStack: 95800,
    events: [
      { type: 'hand_start', handNumber: 14, tableType: 9, playerCount: 6, blinds: { sb: 200, bb: 400, ante: 50, anteMode: 'bb_ante' }, heroPosition: 'SB', players: [
        { position: 'SB', stack: 111600, isHero: true },
        { position: 'BB', stack: null, isHero: false },
        { position: 'UTG', stack: null, isHero: false },
        { position: 'HJ', stack: null, isHero: false },
        { position: 'CO', stack: null, isHero: false },
        { position: 'BTN', stack: null, isHero: false }
      ]},
      { type: 'hole_cards', cards: ['As', 'Jd'] },
      { type: 'action', street: 'preflop', player: 'UTG', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'HJ', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'CO', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'BTN', action: 'fold', potAfter: 900, potAfterBB: 2.25 },
      { type: 'action', street: 'preflop', player: 'SB', action: 'raise', amount: 1000, amountBB: 2.5, potAfter: 1900, potAfterBB: 4.75 },
      { type: 'action', street: 'preflop', player: 'BB', action: 'call', amount: 800, amountBB: 2, potAfter: 2700, potAfterBB: 6.75 },
      { type: 'street', street: 'flop', cards: ['Ac', 'Jh', '7s'] },
      { type: 'action', street: 'flop', player: 'SB', action: 'bet', amount: 1800, amountBB: 4.5, potAfter: 4500, potAfterBB: 11.25 },
      { type: 'action', street: 'flop', player: 'BB', action: 'call', amount: 1800, amountBB: 4.5, potAfter: 6300, potAfterBB: 15.75 },
      { type: 'street', street: 'turn', cards: ['4d'] },
      { type: 'action', street: 'turn', player: 'SB', action: 'bet', amount: 4500, amountBB: 11.25, potAfter: 10800, potAfterBB: 27 },
      { type: 'action', street: 'turn', player: 'BB', action: 'call', amount: 4500, amountBB: 11.25, potAfter: 15300, potAfterBB: 38.25 },
      { type: 'street', street: 'river', cards: ['Tc'] },
      { type: 'action', street: 'river', player: 'SB', action: 'bet', amount: 8500, amountBB: 21.25, potAfter: 23800, potAfterBB: 59.5 },
      { type: 'action', street: 'river', player: 'BB', action: 'raise', amount: 24000, amountBB: 60, potAfter: 47800, potAfterBB: 119.5 },
      { type: 'action', street: 'river', player: 'SB', action: 'call', amount: 15500, amountBB: 38.75, potAfter: 63300, potAfterBB: 158.25 },
      { type: 'showdown', hands: { SB: { cards: ['As', 'Jd'], handRank: 'Two Pair, Aces and Jacks' }, BB: { cards: ['Ah', 'Th'], handRank: 'Two Pair, Aces and Tens' } }},
      { type: 'pot_awarded', winners: ['SB'], amount: 63300, amountBB: 158.25, isChop: false }
    ]
  };
  await fetch(`${BASE_URL}/hands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hand14) });
  console.log('  ✓ Hand #14: SB AJ 투페어 vs BB AT → 쇼다운 승리 (+78bb)');

  console.log('\n✅ 추가 핸드 데이터 생성 완료!');
  console.log('\n📊 추가된 핸드 요약:');
  console.log('   #7:  쇼다운 패배 - 셋 vs 플러시');
  console.log('   #8:  찹 - 보드 스트레이트');
  console.log('   #9:  블러프 캐치 성공');
  console.log('   #10: 멀티웨이 셋 승리');
  console.log('   #11: 쿨러 KK vs AA 패배');
  console.log('   #12: 풀하우스 vs 플러시 승리');
  console.log('   #13: 리버 스트레이트 역전');
  console.log('   #14: 투페어 vs 투페어 승리');
  console.log('\n🔗 http://localhost:3000 에서 확인하세요!');
}

seedMoreHands().catch(console.error);
