'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { Header } from '@/components/layout/header';
import { useRecorderStore } from '@/store/recorder.store';
import { TableSetup } from '@/components/poker/table-setup';
import { CardPicker } from '@/components/poker/card-picker';
import { ActionPanel } from '@/components/poker/action-panel';
import { PotDisplay } from '@/components/poker/pot-display';
import { LogViewer } from '@/components/poker/log-viewer';
import { ShowdownPanel } from '@/components/poker/showdown-panel';
import { AllinBoardInput } from '@/components/poker/allin-board-input';
import { WinnerPanel } from '@/components/poker/winner-panel';
import { ShowdownWizardDialog } from '@/components/poker/showdown-wizard-dialog';
import { Button } from '@/components/ui/button';
import type { BlindStructure, TableType, AnyPosition, Card } from '@/domain/poker/types';

interface LevelData {
  id: string;
  tournamentId: string;
  label: string;
  sb: number;
  bb: number;
  ante: number;
  anteMode: string;
}

interface TournamentData {
  id: string;
  name: string;
  tableType: number;
}

export default function RecordPage() {
  const params = useParams<{ id: string; levelId: string }>();
  const router = useRouter();
  const tournamentId = params.id;
  const levelId = params.levelId;

  const [level, setLevel] = useState<LevelData | null>(null);
  const [tournament, setTournament] = useState<TournamentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    handState,
    isBettingMode,
    isAllInMode,
    handNumber,
    remainingStack,
    totalPlayers,
    remainingPlayers,
    dispatch,
    setSessionContext,
    setMeta,
    setBettingMode,
    setAllInMode,
    buildCompletedHand,
    resetForNextHand,
  } = useRecorderStore();

  // 레벨 + 토너먼트 데이터 fetch
  useEffect(() => {
    async function fetchData() {
      try {
        const [levelRes, tournRes] = await Promise.all([
          fetch(`/api/levels/${levelId}`),
          fetch(`/api/tournaments/${tournamentId}`),
        ]);
        if (levelRes.ok && tournRes.ok) {
          const levelData = await levelRes.json();
          const tournData = await tournRes.json();
          setLevel(levelData);
          setTournament(tournData);

          // 다음 핸드 번호 조회
          const handsRes = await fetch(`/api/hands?levelId=${levelId}`);
          const handsList = handsRes.ok ? await handsRes.json() : [];
          const nextNum = handsList.length + 1;
          setSessionContext(tournamentId, levelId, nextNum);
        }
      } catch {
        // 에러 무시: 오프라인에서도 동작 가능
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [tournamentId, levelId, setSessionContext]);

  // 핸드 저장
  const saveHand = useCallback(async () => {
    setSaving(true);
    try {
      const completed = buildCompletedHand();
      await fetch('/api/hands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId: completed.tournamentId,
          levelId: completed.levelId,
          handNumber: completed.handNumber,
          events: completed.events,
          heroPosition: completed.heroPosition,
          heroCards: completed.heroCards,
          board: completed.board.length > 0 ? completed.board : null,
          winners: completed.winners,
          finalPot: completed.finalPot,
          finalPotBB: completed.finalPotBB,
          result: completed.result,
          playerCount: handState.playerCount,
          remainingStack: remainingStack,
          totalPlayers: totalPlayers,
          remainingPlayers: remainingPlayers,
        }),
      });
    } catch {
      // 에러 무시
    } finally {
      setSaving(false);
    }
  }, [buildCompletedHand, handState.playerCount, remainingStack, totalPlayers, remainingPlayers]);

  const handleSaveAndNext = useCallback(async () => {
    await saveHand();
    resetForNextHand();
  }, [saveHand, resetForNextHand]);

  const handleSaveAndEnd = useCallback(async () => {
    await saveHand();
    router.push(`/tournament/${tournamentId}/level/${levelId}`);
  }, [saveHand, router, tournamentId, levelId]);

  const handleUndo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, [dispatch]);

  if (loading) {
    return (
      <main className="flex min-h-dvh flex-col bg-slate-50">
        <Header title="핸드 기록" showBack />
        <div className="flex flex-1 items-center justify-center">
          <span className="text-sm text-slate-400">로딩중...</span>
        </div>
      </main>
    );
  }

  if (!level || !tournament) {
    return (
      <main className="flex min-h-dvh flex-col bg-slate-50">
        <Header title="핸드 기록" showBack />
        <div className="flex flex-1 items-center justify-center p-4">
          <span className="text-sm text-rose-500">레벨 또는 토너먼트를 찾을 수 없습니다</span>
        </div>
      </main>
    );
  }

  const blinds: BlindStructure = {
    sb: level.sb,
    bb: level.bb,
    ante: level.ante,
    anteMode: level.anteMode as 'bb_ante' | 'per_person',
  };
  const tableType = tournament.tableType as TableType;
  const { phase } = handState;

  return (
    <main className="flex min-h-dvh flex-col bg-slate-50">
      <Header
        title={`#${handNumber} · ${level.label}`}
        showBack
        rightAction={
          phase !== 'setup' && phase !== 'complete' ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleUndo}
              disabled={handState.history.length === 0}
              className="text-xs"
            >
              되돌리기
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-1 flex-col">
        {/* ── SETUP Phase ── */}
        {phase === 'setup' && (
          <TableSetup
            defaultTableType={tableType}
            blinds={blinds}
            defaultMeta={{
              remainingStack,
              totalPlayers,
              remainingPlayers,
            }}
            onConfirm={(data) => {
              if (data.meta) setMeta(data.meta);
              dispatch({
                type: 'SETUP_TABLE',
                tableType: data.tableType,
                playerCount: data.playerCount,
                blinds,
                heroPosition: data.heroPosition,
                players: data.players,
                meta: data.meta,
              });
            }}
          />
        )}

        {/* ── PREFLOP: Hero Card Input ── */}
        {phase === 'preflop' && !handState.heroCards && (
          <CardPicker
            selected={[]}
            requiredCount={2}
            usedCards={[]}
            label="히어로 카드"
            onConfirm={(cards) => {
              dispatch({ type: 'SET_HERO_CARDS', cards: cards as [Card, Card] });
            }}
          />
        )}

        {/* ── ACTION Phases (preflop/flop/turn/river with hero cards) ── */}
        {(phase === 'preflop' || phase === 'flop_action' || phase === 'turn_action' || phase === 'river_action') &&
          handState.heroCards && (
            <div className="flex flex-1 flex-col min-h-0">
              <PotDisplay state={handState} />
              <LogViewer events={handState.events} className="mx-4 my-2" />
              <div className="shrink-0">
                {showWizard ? (
                  <ShowdownWizardDialog
                    state={handState}
                    onConfirm={(aggressor, caller, effectiveStack) => {
                      dispatch({ type: 'SHOWDOWN_WIZARD', aggressor, caller, effectiveStack });
                      setShowWizard(false);
                    }}
                    onCancel={() => setShowWizard(false)}
                  />
                ) : (
                  <ActionPanel
                    state={handState}
                    isBettingMode={isBettingMode}
                    isAllInMode={isAllInMode}
                    onAction={(action, amount) => {
                      if (handState.currentActor) {
                        dispatch({
                          type: 'PLAYER_ACTION',
                          player: handState.currentActor,
                          action,
                          amount,
                        });
                      }
                    }}
                    onAllinResponse={(response, amount) => {
                      if (handState.currentActor) {
                        dispatch({
                          type: 'ALLIN_RESPONSE',
                          player: handState.currentActor,
                          response,
                          amount,
                        });
                      }
                    }}
                    onShowdownWizard={() => setShowWizard(true)}
                    setBettingMode={setBettingMode}
                    setAllInMode={setAllInMode}
                  />
                )}
              </div>
            </div>
          )}

        {/* ── FLOP INPUT ── */}
        {phase === 'flop_input' && (
          <div className="flex flex-1 flex-col min-h-0">
            <PotDisplay state={handState} />
            <LogViewer events={handState.events} className="mx-4 my-2" />
            <div className="shrink-0">
              <CardPicker
                selected={[]}
                requiredCount={3}
                usedCards={[...(handState.heroCards ?? []), ...handState.board]}
                label="플랍 (3장)"
                onConfirm={(cards) => {
                  dispatch({ type: 'DEAL_FLOP', cards: cards as [Card, Card, Card] });
                }}
              />
            </div>
          </div>
        )}

        {/* ── TURN INPUT ── */}
        {phase === 'turn_input' && (
          <div className="flex flex-1 flex-col min-h-0">
            <PotDisplay state={handState} />
            <LogViewer events={handState.events} className="mx-4 my-2" />
            <div className="shrink-0">
              <CardPicker
                selected={[]}
                requiredCount={1}
                usedCards={[...(handState.heroCards ?? []), ...handState.board]}
                label="턴 (1장)"
                onConfirm={(cards) => {
                  dispatch({ type: 'DEAL_TURN', card: cards[0] });
                }}
              />
            </div>
          </div>
        )}

        {/* ── RIVER INPUT ── */}
        {phase === 'river_input' && (
          <div className="flex flex-1 flex-col min-h-0">
            <PotDisplay state={handState} />
            <LogViewer events={handState.events} className="mx-4 my-2" />
            <div className="shrink-0">
              <CardPicker
                selected={[]}
                requiredCount={1}
                usedCards={[...(handState.heroCards ?? []), ...handState.board]}
                label="리버 (1장)"
                onConfirm={(cards) => {
                  dispatch({ type: 'DEAL_RIVER', card: cards[0] });
                }}
              />
            </div>
          </div>
        )}

        {/* ── ALL-IN RUNOUT ── */}
        {phase === 'allin_runout' && (
          <div className="flex flex-1 flex-col min-h-0">
            <PotDisplay state={handState} />
            <LogViewer events={handState.events} className="mx-4 my-2" />
            <div className="shrink-0">
              <AllinBoardInput
                state={handState}
                onSubmitBoard={(board) => {
                  dispatch({ type: 'ALLIN_RUNOUT_BOARD', board });
                }}
              />
            </div>
          </div>
        )}

        {/* ── SHOWDOWN ── */}
        {phase === 'showdown' && (
          <div className="flex flex-1 flex-col min-h-0">
            <PotDisplay state={handState} />
            <LogViewer events={handState.events} className="mx-4 my-2" />
            <div className="shrink-0">
              <ShowdownPanel
                state={handState}
                onSetShowdownHand={(player, cards) => {
                  dispatch({ type: 'SET_SHOWDOWN_HAND', player, cards });
                }}
                onFinalize={(winners, isChop) => {
                  dispatch({ type: 'FINALIZE', winners, isChop });
                }}
              />
            </div>
          </div>
        )}

        {/* ── COMPLETE ── */}
        {phase === 'complete' && (
          <div className="flex flex-1 flex-col min-h-0">
            <PotDisplay state={handState} />
            <LogViewer events={handState.events} className="mx-4 my-2" />
            <div className="shrink-0">
              <WinnerPanel
                state={handState}
                onSaveAndNext={handleSaveAndNext}
                onSaveAndEnd={handleSaveAndEnd}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
