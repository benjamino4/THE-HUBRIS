import React, { useMemo, useState } from 'react';
import {
  Activity,
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  Shield,
  Swords,
  User,
} from 'lucide-react';
import {
  PlayerPredictionResult,
  PlayerTelemetryTurn,
  StudyConfig,
} from '../../types';
import {
  counterMoveForPrediction,
  createSeededActivePlayers,
  formatReactionTime,
  predictPlayerMove,
} from '../../utils/behaviorEngine';

interface StudyPlayerEntry {
  playerId: string;
  playerName: string;
  recentActions: PlayerTelemetryTurn[];
  prediction: PlayerPredictionResult;
}

interface StudyDashboardTabProps {
  adminToken: string;
  livePlayerId: string;
  livePlayerName: string;
  livePlayerHistory: PlayerTelemetryTurn[];
  serverTelemetryByPlayer?: Record<
    string,
    { playerId: string; playerName: string; recentActions: PlayerTelemetryTurn[] }
  >;
  studySettings: StudyConfig;
  onUpdateStudySettings: (
    settings: StudyConfig,
    adminToken: string
  ) => Promise<{ ok: boolean; message: string }>;
}

export const StudyDashboardTab: React.FC<StudyDashboardTabProps> = ({
  adminToken,
  livePlayerId,
  livePlayerName,
  livePlayerHistory,
  serverTelemetryByPlayer,
  studySettings,
  onUpdateStudySettings,
}) => {
  const activePlayers: StudyPlayerEntry[] = useMemo(() => {
    const seeded: StudyPlayerEntry[] = createSeededActivePlayers().map((p) => ({
      playerId: p.playerId,
      playerName: p.playerName,
      recentActions: p.history,
      prediction: predictPlayerMove(p.history),
    }));
    const mergedLiveHistory =
      livePlayerHistory.length > 0
        ? livePlayerHistory
        : serverTelemetryByPlayer?.[livePlayerId]?.recentActions ?? [];

    const liveEntry: StudyPlayerEntry = {
      playerId: livePlayerId || 'player-self',
      playerName: `${livePlayerName || 'Abyssal_Kaelen'} (You · Live)`,
      recentActions: mergedLiveHistory,
      prediction: predictPlayerMove(mergedLiveHistory),
    };

    const serverExtras: StudyPlayerEntry[] = Object.values(
      serverTelemetryByPlayer ?? {}
    )
      .filter((entry) => entry.playerId !== livePlayerId)
      .map((entry) => ({
        playerId: entry.playerId,
        playerName: entry.playerName,
        recentActions: entry.recentActions,
        prediction: predictPlayerMove(entry.recentActions),
      }));

    return [liveEntry, ...serverExtras, ...seeded];
  }, [livePlayerId, livePlayerName, livePlayerHistory, serverTelemetryByPlayer]);

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    activePlayers[0]?.playerId || 'player-self'
  );
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedPlayer =
    activePlayers.find((p) => p.playerId === selectedPlayerId) ?? activePlayers[0];
  const prediction = selectedPlayer.prediction;
  const counterMove = counterMoveForPrediction(prediction);

  const handleTogglePredictionAi = async () => {
    if (!adminToken.trim()) {
      setNotice({
        ok: false,
        text: 'Enter the Admin Bearer Token at the top to toggle Enemy Prediction AI.',
      });
      return;
    }
    setIsSaving(true);
    try {
      const nextVal = !studySettings.applyAiPredictionsToEnemy;
      const res = await onUpdateStudySettings(
        { applyAiPredictionsToEnemy: nextVal },
        adminToken.trim()
      );
      setNotice({ ok: res.ok, text: res.message });
    } finally {
      setIsSaving(false);
    }
  };

  const metrics = [
    {
      label: 'Aggression',
      value: prediction.aggressionScore,
      barClass: 'bg-rose-500',
      textClass: 'text-rose-300',
    },
    {
      label: 'Bluff Rate',
      value: prediction.bluffRate,
      barClass: 'bg-amber-400',
      textClass: 'text-amber-300',
    },
    {
      label: 'Panic Reaction',
      value: prediction.panicReaction,
      barClass: 'bg-fuchsia-500',
      textClass: 'text-fuchsia-300',
    },
    {
      label: 'Predictability',
      value: prediction.predictabilityScore,
      barClass: 'bg-cyan-400',
      textClass: 'text-cyan-300',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: ACTIVE PLAYERS LIST */}
      <aside className="lg:col-span-4 rounded-2xl bg-[#0e121c]/95 border border-cyan-500/25 p-4 space-y-3 shadow-xl">
        <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
          <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            Active Players ({activePlayers.length})
          </h2>
          <span className="text-[10px] font-mono text-cyan-300 uppercase">Live</span>
        </div>

        <div className="space-y-2">
          {activePlayers.map((player) => {
            const selected = player.playerId === selectedPlayer.playerId;
            return (
              <button
                key={player.playerId}
                type="button"
                onClick={() => setSelectedPlayerId(player.playerId)}
                className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer ${
                  selected
                    ? 'bg-cyan-500/15 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                    : 'bg-black/45 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white truncate">
                    {player.playerName}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0 tabular-nums">
                    {player.prediction.confidence}% {player.prediction.predictedMove}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-white/55 tabular-nums">
                  <span>{player.recentActions.length} tracked turns</span>
                  <span>Avg {formatReactionTime(player.prediction.avgReactionTimeMs)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* RIGHT COLUMN: PSYCHOLOGICAL PROFILE + NEXT MOVE PREDICTION */}
      <div className="lg:col-span-8 space-y-5">
        {/* AI PREDICTION FEEDBACK BANNER */}
        <section className="rounded-2xl bg-[#0e121c]/95 border border-cyan-400/35 p-5 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Brain className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                AI Prediction for Next Turn — {selectedPlayer.playerName}
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Heuristic pattern engine analyzing last 5 turns, cast cards, HP%, and hesitation.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/60 border border-cyan-400/40 text-xs font-mono font-bold text-cyan-200 tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {formatReactionTime(prediction.avgReactionTimeMs)} avg
            </span>
          </div>

          <div className="rounded-2xl bg-gradient-to-r from-cyan-950/60 via-[#0b1628] to-rose-950/40 border border-cyan-400/40 p-4 space-y-2">
            <p className="text-sm sm:text-base font-black text-white">
              {prediction.statement}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-cyan-200">{prediction.hudWhisper}</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/45 font-black text-rose-200">
                {counterMove === 'GUARD' ? (
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Recommended AI Counter: {counterMove}
              </span>
            </div>
          </div>

          {/* PSYCHOLOGICAL PROFILE PROGRESS BARS */}
          <div className="space-y-3 pt-1">
            <h3 className="text-xs font-black uppercase tracking-wider text-white/80 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              Psychological Profile
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white/85">{m.label}</span>
                    <span className={`font-mono tabular-nums ${m.textClass}`}>{m.value}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${m.barClass}`}
                      style={{ width: `${Math.max(4, Math.min(100, m.value))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* APPLY AI PREDICTIONS TO ENEMY AI TOGGLE */}
          <div className="rounded-xl bg-black/55 border border-white/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-rose-400" aria-hidden="true" />
                Apply AI Predictions to Enemy AI
              </p>
              <p className="text-[11px] text-white/60 mt-0.5">
                When enabled, Arena opponents read player telemetry live and auto-counter predicted moves.
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleTogglePredictionAi}
              className={`px-4 py-2.5 rounded-xl border text-xs font-black uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
                studySettings.applyAiPredictionsToEnemy
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.35)]'
                  : 'bg-white/[0.06] border-white/20 text-white/75 hover:text-white'
              }`}
            >
              {isSaving
                ? 'Updating...'
                : studySettings.applyAiPredictionsToEnemy
                  ? 'ON · Counter AI Active'
                  : 'OFF · Enable Counter AI'}
            </button>
          </div>

          {notice && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold flex items-center gap-2 ${
                notice.ok
                  ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-950/50 border-rose-400/50 text-rose-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{notice.text}</span>
            </div>
          )}
        </section>

        {/* LAST 5 TURNS TELEMETRY LOG */}
        <section className="rounded-2xl bg-[#0e121c]/95 border border-white/10 p-5 space-y-3 shadow-xl">
          <h3 className="text-xs font-black uppercase tracking-wider text-white/85">
            Recent Combat Telemetry (Last 5 Actions)
          </h3>

          {selectedPlayer.recentActions.length === 0 ? (
            <p className="text-xs text-white/50 py-3">
              No turns recorded yet for this contender. Enter an Arena match and play cards to stream live telemetry.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedPlayer.recentActions
                .slice(-5)
                .reverse()
                .map((turn, idx) => (
                  <div
                    key={`${turn.timestamp}-${turn.turnNumber}-${idx}`}
                    className="rounded-xl bg-black/50 border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[10px] font-bold text-white/70 tabular-nums">
                        T{turn.turnNumber}
                      </span>
                      <span
                        className={`font-black uppercase ${
                          turn.action === 'ATTACK'
                            ? 'text-rose-300'
                            : turn.action === 'GUARD'
                              ? 'text-cyan-300'
                              : 'text-amber-300'
                        }`}
                      >
                        {turn.action}
                      </span>
                      <span className="text-white/75 truncate">
                        {turn.cardName ? `with ${turn.cardName}` : '(No Card)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px] text-white/65 tabular-nums">
                      <span>HP {turn.playerHpPct}%</span>
                      <span className="text-cyan-300">{formatReactionTime(turn.reactionTime)}</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
