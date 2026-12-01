/**
 * creachtheo.fr/admin — pilotage de l'assistant IA en direct :
 *  - Vue d'ensemble : santé du modèle, volumes, erreurs, intentions, notes ;
 *  - Conversations : logs en direct (trace du workflow, 👍/👎, « Corriger ») ;
 *  - Corrections : réponses validées, servies telles quelles ou injectées en exemple ;
 *  - Réglages : modèle, repli, température, règles de prompt, interrupteur.
 * Toute modification est effective en moins d'une minute, sans redéploiement.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Wand2,
} from "lucide-react";
import { adminApi, getAdminKey, setAdminKey } from "./adminApi";
import { modelLabel } from "../studio/ai/aiClient";

const ACCENT = "#facc15";

const fmtTime = (ts) =>
  new Date(ts).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : "—");

const Card = ({ children, className = "" }) => (
  <div className={`rounded-xl border border-white/10 bg-white/[0.03] ${className}`}>{children}</div>
);

const Badge = ({ children, tone = "gray" }) => {
  const tones = {
    gray: "border-white/10 text-gray-300",
    green: "border-emerald-500/30 text-emerald-300 bg-emerald-500/10",
    red: "border-red-500/30 text-red-300 bg-red-500/10",
    amber: "border-amber-500/30 text-amber-300 bg-amber-500/10",
    blue: "border-sky-500/30 text-sky-300 bg-sky-500/10",
    violet: "border-violet-500/30 text-violet-300 bg-violet-500/10",
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
};

const ROUTE_TONE = { llm: "blue", correction: "violet", deterministic: "gray", error: "red", maintenance: "amber" };
const STATUS_TONE = { ok: "green", empty: "amber", error: "red", aborted: "gray" };

const Btn = ({ children, onClick, tone = "ghost", disabled, title, type = "button" }) => {
  const cls =
    tone === "primary"
      ? "text-black font-semibold"
      : tone === "danger"
      ? "border border-red-500/30 text-red-300 hover:bg-red-500/10"
      : "border border-white/10 text-gray-200 hover:bg-white/5";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition disabled:opacity-40 ${cls}`}
      style={tone === "primary" ? { backgroundColor: ACCENT } : undefined}
    >
      {children}
    </button>
  );
};

const inputCls =
  "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-gray-100 outline-none focus:border-yellow-400/50";

// ---------------------------------------------------------------- Login
const Login = ({ onLogin }) => {
  const [key, setKey] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setAdminKey(key.trim());
    try {
      await adminApi.getConfig();
      onLogin();
    } catch (e2) {
      setAdminKey("");
      setErr(e2.status === 401 ? "Clé refusée." : `Worker injoignable (${e2.message}).`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-[#0b0d12] p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <div className="flex items-center gap-2 text-white">
          <Bot className="h-6 w-6" style={{ color: ACCENT }} />
          <h1 className="text-lg font-semibold">Admin de l'assistant</h1>
        </div>
        <input
          type="password"
          autoFocus
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="ADMIN_KEY"
          className={inputCls}
        />
        {err && <p className="text-sm text-red-400">{err}</p>}
        <Btn tone="primary" type="submit" disabled={!key.trim() || busy}>
          Entrer
        </Btn>
      </form>
    </div>
  );
};

// ---------------------------------------------------------------- Overview
const Overview = () => {
  const [days, setDays] = useState(7);
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [s, h] = await Promise.all([adminApi.stats(days), adminApi.modelHealth()]);
      setStats(s);
      setHealth(h);
    } catch (e) {
      setErr(e.message);
    }
  }, [days]);
  useEffect(() => {
    load();
  }, [load]);

  const tot = stats?.totals || {};
  const maxDay = Math.max(1, ...(stats?.perDay || []).map((d) => d.turns));
  const rated = (tot.up || 0) + (tot.down || 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Card className="flex items-center gap-3 px-4 py-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${health?.ok ? "bg-emerald-400" : health ? "bg-red-500" : "bg-gray-500"}`}
          />
          <div className="text-sm">
            <div className="text-white">
              {health ? (health.ok ? "Modèle opérationnel" : "Modèle en panne") : "Vérification…"}
            </div>
            <div className="text-xs text-gray-500">
              {health?.model ? modelLabel(health.model) : ""} {health?.ms ? `· ${health.ms} ms` : ""}
              {health?.error ? ` · ${health.error}` : ""}
            </div>
          </div>
        </Card>
        <div className="ml-auto flex items-center gap-2">
          {[1, 7, 30].map((d) => (
            <Btn key={d} tone={d === days ? "primary" : "ghost"} onClick={() => setDays(d)}>
              {d === 1 ? "24 h" : `${d} j`}
            </Btn>
          ))}
          <Btn onClick={load} title="Rafraîchir">
            <RefreshCw className="h-3.5 w-3.5" />
          </Btn>
        </div>
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {[
          ["Messages", tot.turns ?? "—"],
          ["Sessions", tot.sessions ?? "—"],
          ["Erreurs", tot.errors ?? 0, tot.errors ? "text-red-400" : ""],
          ["Réponses vides", tot.empties ?? 0, tot.empties ? "text-amber-300" : ""],
          ["Satisfaction", rated ? pct(tot.up || 0, rated) : "—", "", `${tot.up || 0} 👍 · ${tot.down || 0} 👎`],
          ["Latence moy.", tot.avg_latency ? `${(tot.avg_latency / 1000).toFixed(1)} s` : "—"],
        ].map(([label, value, cls = "", sub]) => (
          <Card key={label} className="p-4">
            <div className="text-xs text-gray-500">{label}</div>
            <div className={`mt-1 text-2xl font-semibold tabular-nums text-white ${cls}`}>{value}</div>
            {sub && <div className="mt-0.5 text-[11px] text-gray-500">{sub}</div>}
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="mb-3 text-sm font-medium text-white">Messages par jour</div>
        {stats?.perDay?.length ? (
          <div className="flex h-32 items-end gap-1.5">
            {stats.perDay.map((d) => (
              <div key={d.day} className="flex max-w-[48px] flex-1 flex-col items-center gap-1" title={`${d.day} : ${d.turns} messages, ${d.errors} erreurs`}>
                <div className="flex w-full flex-col justify-end" style={{ height: 100 }}>
                  <div className="w-full rounded-t bg-red-500/70" style={{ height: `${(d.errors / maxDay) * 100}%` }} />
                  <div className="w-full rounded-t" style={{ height: `${((d.turns - d.errors) / maxDay) * 100}%`, backgroundColor: ACCENT }} />
                </div>
                <div className="text-[10px] text-gray-500">{d.day.slice(5)}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">Aucun message sur la période.</p>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <div className="mb-2 text-sm font-medium text-white">Intentions</div>
          <table className="w-full text-sm">
            <tbody>
              {(stats?.intents || []).map((r) => (
                <tr key={r.intent} className="border-t border-white/5">
                  <td className="py-1.5 text-gray-300">{r.intent}</td>
                  <td className="py-1.5 text-right tabular-nums text-gray-400">{r.n}</td>
                  <td className="py-1.5 text-right text-xs text-red-300">{r.down ? `${r.down} 👎` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="p-4">
          <div className="mb-2 text-sm font-medium text-white">Modèles et routes</div>
          <table className="w-full text-sm">
            <tbody>
              {(stats?.models || []).map((r) => (
                <tr key={r.model} className="border-t border-white/5">
                  <td className="py-1.5 text-gray-300">{modelLabel(r.model)}</td>
                  <td className="py-1.5 text-right tabular-nums text-gray-400">{r.n}</td>
                  <td className="py-1.5 text-right text-xs text-gray-500">{r.avg_latency ? `${r.avg_latency} ms` : ""}</td>
                </tr>
              ))}
              {(stats?.routes || []).map((r) => (
                <tr key={`route-${r.route}`} className="border-t border-white/5">
                  <td className="py-1.5">
                    <Badge tone={ROUTE_TONE[r.route] || "gray"}>{r.route || "?"}</Badge>
                  </td>
                  <td className="py-1.5 text-right tabular-nums text-gray-400">{r.n}</td>
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 text-xs text-gray-500">
            {stats?.corrections?.n || 0} correction(s) active(s), servie(s) {stats?.corrections?.hits || 0} fois
          </div>
        </Card>
        <Card className="p-4">
          <div className="mb-2 flex items-center gap-1.5 text-sm font-medium text-white">
            <AlertTriangle className="h-4 w-4 text-red-400" /> Erreurs fréquentes
          </div>
          {stats?.errors?.length ? (
            <ul className="space-y-2 text-xs">
              {stats.errors.map((e) => (
                <li key={e.error} className="rounded-lg bg-red-500/5 p-2">
                  <div className="text-red-300">{e.error}</div>
                  <div className="mt-0.5 text-gray-500">
                    {e.n}× · dernière {fmtTime(e.last)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">Rien à signaler 🎉</p>
          )}
        </Card>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Correction form
const CorrectionForm = ({ initial, onSaved, onCancel }) => {
  const [c, setC] = useState({ lang: "fr", mode: "auto", question: "", answer: "", ...initial });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const save = async () => {
    setBusy(true);
    setErr("");
    try {
      if (c.id) await adminApi.updateCorrection(c.id, c);
      else await adminApi.addCorrection(c);
      onSaved?.();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2 rounded-lg border border-yellow-400/20 bg-yellow-400/[0.03] p-3">
      <label className="block text-xs text-gray-400">
        Question type
        <input className={`${inputCls} mt-1`} value={c.question} onChange={(e) => setC({ ...c, question: e.target.value })} />
      </label>
      <label className="block text-xs text-gray-400">
        Bonne réponse (tags d'action autorisés, ex. [[do:project:vectokid]])
        <textarea rows={3} className={`${inputCls} mt-1`} value={c.answer} onChange={(e) => setC({ ...c, answer: e.target.value })} />
      </label>
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
        <select className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5" value={c.lang} onChange={(e) => setC({ ...c, lang: e.target.value })}>
          <option value="fr">FR</option>
          <option value="en">EN</option>
        </select>
        <select className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5" value={c.mode} onChange={(e) => setC({ ...c, mode: e.target.value })}>
          <option value="auto">auto : directe si très proche, sinon exemple</option>
          <option value="direct">directe uniquement</option>
          <option value="example">exemple uniquement (le modèle reformule)</option>
        </select>
        <div className="ml-auto flex gap-2">
          {onCancel && <Btn onClick={onCancel}>Annuler</Btn>}
          <Btn tone="primary" onClick={save} disabled={busy || !c.question.trim() || !c.answer.trim()}>
            <Save className="h-3.5 w-3.5" /> Enregistrer
          </Btn>
        </div>
      </div>
      {err && <p className="text-xs text-red-400">{err}</p>}
    </div>
  );
};

// ---------------------------------------------------------------- Logs
const LogRow = ({ log, onChanged, onSession }) => {
  const [open, setOpen] = useState(false);
  const [fixing, setFixing] = useState(false);
  const rate = async (r) => {
    await adminApi.rateLog(log.id, log.rating === r ? null : r);
    onChanged();
  };
  const reply = (log.reply || "").split("\n---\n")[0];
  return (
    <div className="border-t border-white/5 py-3">
      <div className="flex items-start gap-3">
        <button onClick={() => setOpen((o) => !o)} className="mt-0.5 text-gray-500 hover:text-gray-300" aria-label="Détails">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
            <span className="tabular-nums">{fmtTime(log.ts)}</span>
            <Badge tone={STATUS_TONE[log.status]}>{log.status}</Badge>
            {log.route && <Badge tone={ROUTE_TONE[log.route] || "gray"}>{log.route}</Badge>}
            {log.intent && <Badge>{log.intent}{log.confidence != null ? ` ${Number(log.confidence).toFixed(2)}` : ""}</Badge>}
            {log.model && <span>{modelLabel(log.model)}</span>}
            {log.latency_ms != null && <span>· {log.latency_ms} ms</span>}
            {log.source === "worker" && <Badge tone="red">worker</Badge>}
            {log.session && (
              <button onClick={() => onSession(log.session)} className="underline decoration-dotted hover:text-gray-300">
                session {log.session.slice(0, 6)}
              </button>
            )}
          </div>
          {log.message && <div className="text-sm text-white">« {log.message} »</div>}
          {reply && <div className="whitespace-pre-wrap text-sm text-gray-400">{reply}</div>}
          {log.error && <div className="text-xs text-red-300">{log.error}</div>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => rate(1)}
            className={`rounded p-1.5 ${log.rating === 1 ? "bg-emerald-500/15 text-emerald-300" : "text-gray-500 hover:bg-white/5"}`}
            title="Bonne réponse"
          >
            <ThumbsUp className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => rate(-1)}
            className={`rounded p-1.5 ${log.rating === -1 ? "bg-red-500/15 text-red-300" : "text-gray-500 hover:bg-white/5"}`}
            title="Mauvaise réponse"
          >
            <ThumbsDown className="h-3.5 w-3.5" />
          </button>
          {log.message && (
            <Btn onClick={() => setFixing((f) => !f)} title="Écrire la bonne réponse">
              <Wand2 className="h-3.5 w-3.5" /> Corriger
            </Btn>
          )}
        </div>
      </div>
      {fixing && (
        <div className="mt-2 pl-7">
          <CorrectionForm
            initial={{ question: log.message, answer: reply, lang: log.lang || "fr", sourceLog: log.id }}
            onCancel={() => setFixing(false)}
            onSaved={() => {
              setFixing(false);
              adminApi.rateLog(log.id, -1).finally(onChanged);
            }}
          />
        </div>
      )}
      {open && (
        <div className="mt-2 space-y-2 pl-7">
          {Array.isArray(log.trace) && (
            <ol className="space-y-1 font-mono text-[11px]">
              {log.trace.map((s, i) => {
                const { step, ms, ...rest } = s;
                return (
                  <li key={i} className="flex gap-2">
                    <span className="w-24 shrink-0 text-yellow-300/80">{step}</span>
                    <span className="w-14 shrink-0 text-right tabular-nums text-gray-500">{ms} ms</span>
                    <span className="break-all text-gray-400">{JSON.stringify(rest)}</span>
                  </li>
                );
              })}
            </ol>
          )}
          {log.reply?.includes("\n---\n") && (
            <pre className="whitespace-pre-wrap rounded bg-black/30 p-2 text-[11px] text-amber-200/80">
              {log.reply.split("\n---\n")[1]}
            </pre>
          )}
          <Btn
            tone="danger"
            onClick={async () => {
              await adminApi.deleteLog(log.id);
              onChanged();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Supprimer ce log
          </Btn>
        </div>
      )}
    </div>
  );
};

const Logs = () => {
  const [filters, setFilters] = useState({ status: "", rating: "", route: "", q: "", session: "" });
  const [logs, setLogs] = useState([]);
  const [live, setLive] = useState(true);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { logs: rows } = await adminApi.logs({ ...filters, limit: 100 });
      setLogs(rows);
      setErr("");
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);
  // « En direct » : rafraîchit toutes les 5 s pendant que l'onglet est visible.
  useEffect(() => {
    if (!live) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 5000);
    return () => clearInterval(id);
  }, [live, load]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const sel = "rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-gray-200";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input placeholder="Rechercher dans les messages…" value={filters.q} onChange={set("q")} className={`${inputCls} max-w-xs py-1.5 text-xs`} />
        <select value={filters.status} onChange={set("status")} className={sel}>
          <option value="">Tous statuts</option>
          <option value="ok">ok</option>
          <option value="error">erreurs</option>
          <option value="empty">réponses vides</option>
          <option value="aborted">interrompus</option>
        </select>
        <select value={filters.rating} onChange={set("rating")} className={sel}>
          <option value="">Toutes notes</option>
          <option value="down">👎</option>
          <option value="up">👍</option>
          <option value="none">non notés</option>
        </select>
        <select value={filters.route} onChange={set("route")} className={sel}>
          <option value="">Toutes routes</option>
          <option value="llm">llm</option>
          <option value="correction">correction</option>
          <option value="deterministic">action</option>
          <option value="error">erreur worker</option>
        </select>
        {filters.session && (
          <Btn onClick={() => setFilters((f) => ({ ...f, session: "" }))}>session {filters.session.slice(0, 6)} ✕</Btn>
        )}
        <label className="ml-auto flex items-center gap-2 text-xs text-gray-400">
          <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} />
          <span className="flex items-center gap-1">
            {live && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />} En direct
          </span>
        </label>
        <Btn onClick={load} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </Btn>
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}
      <Card className="px-4">
        {logs.length ? (
          logs.map((l) => (
            <LogRow key={l.id} log={l} onChanged={load} onSession={(s) => setFilters((f) => ({ ...f, session: s }))} />
          ))
        ) : (
          <p className="py-6 text-center text-sm text-gray-500">Aucune conversation pour ces filtres.</p>
        )}
      </Card>
    </div>
  );
};

// ---------------------------------------------------------------- Corrections
const Corrections = () => {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null); // id | "new"
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    try {
      const { corrections } = await adminApi.corrections();
      setList(corrections);
    } catch (e) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <p className="text-sm text-gray-400">
          Une question proche (similarité ≥ seuil « direct ») reçoit la réponse telle quelle, sans appel au modèle. Plus loin, la
          paire est injectée en exemple et le modèle reformule.
        </p>
        <div className="ml-auto">
          <Btn tone="primary" onClick={() => setEditing("new")}>
            <Plus className="h-3.5 w-3.5" /> Nouvelle
          </Btn>
        </div>
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}
      {editing === "new" && (
        <CorrectionForm
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
      <div className="space-y-2">
        {list.map((c) =>
          editing === c.id ? (
            <CorrectionForm
              key={c.id}
              initial={c}
              onCancel={() => setEditing(null)}
              onSaved={() => {
                setEditing(null);
                load();
              }}
            />
          ) : (
            <Card key={c.id} className={`p-3 ${c.enabled ? "" : "opacity-50"}`}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-white">« {c.question} »</div>
                  <div className="mt-1 whitespace-pre-wrap text-sm text-gray-400">{c.answer}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-gray-500">
                    <Badge>{c.lang.toUpperCase()}</Badge>
                    <Badge tone="violet">{c.mode}</Badge>
                    <span>servie {c.hits}×</span>
                    {!c.embedded && <Badge tone="amber">sans embedding : correspondance lexicale</Badge>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <label className="mr-1 flex items-center gap-1 text-xs text-gray-400">
                    <input
                      type="checkbox"
                      checked={Boolean(c.enabled)}
                      onChange={async (e) => {
                        await adminApi.updateCorrection(c.id, { enabled: e.target.checked });
                        load();
                      }}
                    />
                    active
                  </label>
                  <Btn onClick={() => setEditing(c.id)} title="Modifier">
                    <Pencil className="h-3.5 w-3.5" />
                  </Btn>
                  <Btn
                    tone="danger"
                    title="Supprimer"
                    onClick={async () => {
                      if (!window.confirm("Supprimer cette correction ?")) return;
                      await adminApi.deleteCorrection(c.id);
                      load();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Btn>
                </div>
              </div>
            </Card>
          )
        )}
        {!list.length && editing !== "new" && (
          <p className="text-sm text-gray-500">
            Aucune correction. Le plus simple : dans « Conversations », bouton « Corriger » sur une mauvaise réponse.
          </p>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Settings
const SettingsPanel = () => {
  const [cfg, setCfg] = useState(null);
  const [models, setModels] = useState([]);
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    adminApi
      .getConfig()
      .then(({ config, models: m }) => {
        setCfg(config);
        setModels(m || []);
        setSaved(JSON.stringify(config));
      })
      .catch((e) => setErr(e.message));
  }, []);

  const dirty = useMemo(() => cfg && JSON.stringify(cfg) !== saved, [cfg, saved]);
  if (!cfg) return <p className="text-sm text-gray-500">{err || "Chargement…"}</p>;
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));
  const setLang = (k, lang, v) => setCfg((c) => ({ ...c, [k]: { ...c[k], [lang]: v } }));

  const save = async () => {
    setBusy(true);
    setErr("");
    try {
      const { config } = await adminApi.putConfig(cfg);
      setCfg(config);
      setSaved(JSON.stringify(config));
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  const exportJsonl = async () => {
    const text = await adminApi.exportJsonl();
    const url = URL.createObjectURL(new Blob([text], { type: "application/x-ndjson" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `assistant-dataset-${new Date().toISOString().slice(0, 10)}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const modelOptions = (value) => (
    <>
      {models.map((m) => (
        <option key={m} value={m}>
          {m} · {modelLabel(m)}
        </option>
      ))}
      {value && !models.includes(value) && <option value={value}>{value}</option>}
    </>
  );
  const sel = "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-gray-100";

  return (
    <div className="space-y-5">
      <Card className="flex items-center gap-4 p-4">
        <label className="flex items-center gap-2 text-sm text-white">
          <input type="checkbox" checked={cfg.enabled} onChange={(e) => set("enabled", e.target.checked)} />
          Assistant activé
        </label>
        <span className="text-xs text-gray-500">Désactivé : le widget affiche le message de maintenance, aucun appel au modèle.</span>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3 p-4">
          <div className="text-sm font-medium text-white">Modèles</div>
          <label className="block text-xs text-gray-400">
            Réponses
            <select className={`${sel} mt-1`} value={cfg.model} onChange={(e) => set("model", e.target.value)}>
              {modelOptions(cfg.model)}
            </select>
          </label>
          <label className="block text-xs text-gray-400">
            Repli si le modèle tombe (dans l'ordre)
            <div className="mt-1 flex flex-wrap gap-2">
              {models.map((m) => (
                <label key={m} className="flex items-center gap-1 text-xs text-gray-300">
                  <input
                    type="checkbox"
                    checked={cfg.fallbackModels.includes(m)}
                    onChange={(e) =>
                      set(
                        "fallbackModels",
                        e.target.checked ? [...cfg.fallbackModels, m] : cfg.fallbackModels.filter((x) => x !== m)
                      )
                    }
                  />
                  {m}
                </label>
              ))}
            </div>
            <div className="mt-1 text-[11px] text-gray-500">Ordre actuel : {cfg.fallbackModels.join(" → ") || "aucun"}</div>
          </label>
          <label className="block text-xs text-gray-400">
            Tâches courtes (classifieur, suggestions)
            <select className={`${sel} mt-1`} value={cfg.auxModel} onChange={(e) => set("auxModel", e.target.value)}>
              {modelOptions(cfg.auxModel)}
            </select>
          </label>
        </Card>

        <Card className="space-y-3 p-4">
          <div className="text-sm font-medium text-white">Génération et corrections</div>
          <label className="block text-xs text-gray-400">
            Température : <span className="text-white">{cfg.temperature}</span> (bas = factuel, haut = créatif)
            <input type="range" min="0" max="1.2" step="0.05" value={cfg.temperature} onChange={(e) => set("temperature", Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-xs text-gray-400">
            Tokens max par réponse
            <input type="number" min="64" max="1500" className={`${inputCls} mt-1`} value={cfg.maxTokens} onChange={(e) => set("maxTokens", Number(e.target.value))} />
          </label>
          <label className="block text-xs text-gray-400">
            Seuil réponse directe : <span className="text-white">{cfg.correctionDirect}</span>
            <input type="range" min="0.75" max="1" step="0.01" value={cfg.correctionDirect} onChange={(e) => set("correctionDirect", Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-xs text-gray-400">
            Seuil injection en exemple : <span className="text-white">{cfg.correctionExample}</span>
            <input type="range" min="0.4" max="0.95" step="0.01" value={cfg.correctionExample} onChange={(e) => set("correctionExample", Number(e.target.value))} className="mt-1 w-full" />
          </label>
        </Card>
      </div>

      <Card className="space-y-3 p-4">
        <div className="text-sm font-medium text-white">Consignes supplémentaires (ajoutées au prompt système, prioritaires)</div>
        <div className="grid gap-3 md:grid-cols-2">
          {["fr", "en"].map((l) => (
            <label key={l} className="block text-xs text-gray-400">
              {l.toUpperCase()}
              <textarea
                rows={6}
                className={`${inputCls} mt-1 font-mono text-xs`}
                value={cfg.extraRules[l]}
                placeholder={l === "fr" ? "Ex. : Quand on demande pourquoi il s'est reconverti, explique la vraie raison…" : "E.g. Always mention…"}
                onChange={(e) => setLang("extraRules", l, e.target.value)}
              />
            </label>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {["fr", "en"].map((l) => (
            <label key={l} className="block text-xs text-gray-400">
              Message de maintenance {l.toUpperCase()}
              <textarea rows={2} className={`${inputCls} mt-1 text-xs`} value={cfg.maintenanceMessage[l]} onChange={(e) => setLang("maintenanceMessage", l, e.target.value)} />
            </label>
          ))}
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-1 flex items-center gap-3 border-t border-white/10 bg-[#0b0d12]/95 px-1 py-3 backdrop-blur">
        <Btn tone="primary" onClick={save} disabled={!dirty || busy}>
          <Save className="h-3.5 w-3.5" /> {dirty ? "Enregistrer (effectif en moins d'1 min)" : "Enregistré"}
        </Btn>
        {!dirty && <Check className="h-4 w-4 text-emerald-400" />}
        {err && <span className="text-sm text-red-400">{err}</span>}
        <div className="ml-auto">
          <Btn onClick={exportJsonl} title="Corrections + réponses notées 👍, au format chat, pour un futur fine-tuning LoRA">
            <Download className="h-3.5 w-3.5" /> Export JSONL
          </Btn>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Shell
const TABS = [
  { id: "overview", label: "Vue d'ensemble", icon: Activity, Comp: Overview },
  { id: "logs", label: "Conversations", icon: MessageSquare, Comp: Logs },
  { id: "corrections", label: "Corrections", icon: Wand2, Comp: Corrections },
  { id: "settings", label: "Réglages", icon: Settings, Comp: SettingsPanel },
];

const AdminApp = () => {
  const [authed, setAuthed] = useState(Boolean(getAdminKey()));
  const [tab, setTab] = useState(() => window.location.hash.slice(1) || "overview");

  useEffect(() => {
    document.title = "Admin · assistant";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
  useEffect(() => {
    if (window.location.hash.slice(1) !== tab) window.location.hash = tab;
  }, [tab]);
  // Lien direct / bouton précédent : l'onglet suit le #hash.
  useEffect(() => {
    const onHash = () => setTab(window.location.hash.slice(1) || "overview");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (!authed) return <Login onLogin={() => setAuthed(true)} />;
  const Current = (TABS.find((x) => x.id === tab) || TABS[0]).Comp;

  return (
    <div className="min-h-screen bg-[#0b0d12] text-gray-200">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b0d12]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <Bot className="h-5 w-5" style={{ color: ACCENT }} />
          <span className="mr-4 text-sm font-semibold text-white">Assistant · admin</span>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ${
                tab === id ? "bg-white/10 text-white" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
          <button
            onClick={() => {
              setAdminKey("");
              setAuthed(false);
            }}
            className="ml-auto inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Déconnexion
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Current />
      </main>
    </div>
  );
};

export default AdminApp;
