'use client';

import { create } from 'zustand';
import type { HandState, HandAction } from '@/domain/hand-state/types';
import { createInitialHandState } from '@/domain/hand-state/types';
import { handReducer } from '@/domain/hand-state/machine';
import type { BlindStructure, AnyPosition, Card, CompletedHand } from '@/domain/poker/types';
import { getSurvivors } from '@/domain/poker/position';
import { chipsToBB } from '@/lib/chips';
import { v4 as uuid } from 'uuid';

interface RecorderState {
  // Hand state machine
  handState: HandState;

  // Session context
  tournamentId: string;
  levelId: string;
  handNumber: number;

  // Persistent meta (kept across hands)
  remainingStack: number | null;
  totalPlayers: number | null;
  remainingPlayers: number | null;

  // UI state
  isBettingMode: boolean;
  isAllInMode: boolean;

  // Actions
  dispatch: (action: HandAction) => void;
  setSessionContext: (tournamentId: string, levelId: string, startHandNumber: number) => void;
  setMeta: (meta: { remainingStack?: number | null; totalPlayers?: number | null; remainingPlayers?: number | null }) => void;
  setBettingMode: (on: boolean) => void;
  setAllInMode: (on: boolean) => void;
  buildCompletedHand: () => CompletedHand;
  resetForNextHand: () => void;
}

export const useRecorderStore = create<RecorderState>((set, get) => ({
  handState: createInitialHandState(),
  tournamentId: '',
  levelId: '',
  handNumber: 1,
  remainingStack: null,
  totalPlayers: null,
  remainingPlayers: null,
  isBettingMode: false,
  isAllInMode: false,

  dispatch: (action) => {
    const { handState } = get();
    const newState = handReducer(handState, action);
    set({ handState: newState, isBettingMode: false, isAllInMode: false });
  },

  setSessionContext: (tournamentId, levelId, startHandNumber) => {
    set({ tournamentId, levelId, handNumber: startHandNumber });
  },

  setMeta: (meta) => {
    set((s) => ({
      remainingStack: meta.remainingStack ?? s.remainingStack,
      totalPlayers: meta.totalPlayers ?? s.totalPlayers,
      remainingPlayers: meta.remainingPlayers ?? s.remainingPlayers,
    }));
  },

  setBettingMode: (on) => set({ isBettingMode: on, isAllInMode: false }),
  setAllInMode: (on) => set({ isAllInMode: on, isBettingMode: false }),

  buildCompletedHand: () => {
    const { handState, tournamentId, levelId, handNumber, remainingStack, totalPlayers, remainingPlayers } = get();
    const survivors = getSurvivors(handState.activePlayers, handState.foldedPlayers);
    const winners = handState.winners.length > 0
      ? handState.winners
      : survivors.length === 1 ? survivors : [];

    const heroIsWinner = winners.includes(handState.heroPosition);
    const heroFolded = handState.foldedPlayers.includes(handState.heroPosition);
    let result: 'win' | 'lose' | 'chop' | 'fold' = 'lose';
    if (heroFolded) result = 'fold';
    else if (winners.length > 1 && heroIsWinner) result = 'chop';
    else if (heroIsWinner) result = 'win';

    // Update hand_start event with handNumber and meta
    const events = [...handState.events];
    if (events.length > 0 && events[0].type === 'hand_start') {
      events[0] = {
        ...events[0],
        handNumber,
        meta: { remainingStack: remainingStack ?? undefined, totalPlayers: totalPlayers ?? undefined, remainingPlayers: remainingPlayers ?? undefined },
      };
    }

    return {
      id: uuid(),
      tournamentId,
      levelId,
      handNumber,
      events,
      board: [...handState.board],
      heroCards: handState.heroCards ?? (['?', '?'] as unknown as [Card, Card]),
      heroPosition: handState.heroPosition,
      winners,
      finalPot: handState.pot,
      finalPotBB: chipsToBB(handState.pot, handState.blinds.bb),
      result,
      createdAt: new Date().toISOString(),
    };
  },

  resetForNextHand: () => {
    set((s) => ({
      handState: createInitialHandState(),
      handNumber: s.handNumber + 1,
      isBettingMode: false,
      isAllInMode: false,
    }));
  },
}));
