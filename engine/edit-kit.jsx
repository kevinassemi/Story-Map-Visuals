/* BEGIN USAGE */
// edit-kit.jsx — owner content-editing overlay for story-map stories
// (platform requirement "card text AND numbers" + story-common
// editing-contract.md; the map-side half of story-schema.md §7's edit mode).
// Loads AFTER engine/story-kit.jsx (for the shared theme; falls back if absent)
// and BEFORE any story.jsx. Exposed on window.EditKit and flat on window.
//
// What it is: a FIELD-OVERRIDE overlay, not a structural editor. Story content
// stays authored in story.jsx; the owner overrides individual fields (card
// copy, KPI values, chart-row numbers, detail copy) per browser, then exports
// the overrides as JSON to be committed back into the story source. This is
// the interim bridge until stories are ported to the v3 story-as-data schema
// (story-schema.md §8.4), at which point exported overrides fold into the
// ported data and this kit's export retires in favor of whole-story export.
//
// Exports:
//   EditProvider({ config:{ storyKey, editPass?, theme? }, children })
//     storyKey  — REQUIRED; namespaces persistence (`story:<storyKey>:overrides`
//                 in localStorage, `story:<storyKey>:editpass` in sessionStorage)
//                 so stories on one origin never collide (schema §7.1 rule).
//     editPass  — optional soft password. A CONVENIENCE GATE ONLY — it ships in
//                 page source, is checked client-side, and must never be
//                 described as security (editing-contract.md "Gating").
//                 sessionStorage remembers a successful unlock for the session.
//   useEditable(chapterKey, field, fallback) → value
//     Returns the owner's override when an edit session is active, else the
//     authored fallback. Numeric fields are hardened: when `fallback` is a
//     number the override must pass Number.isFinite or the fallback wins
//     (corrupt localStorage can never NaN-cascade into layout — HANDOFF
//     finding-1 class). Overrides render ONLY inside an active edit session:
//     visitors never see drafts.
//   useEditActive() → bool — is an edit session active (pencils visible)?
//   Editable({ ch, field, fallback, label?, kind?, as?, style? })
//     Renders the effective value as text with an inline pencil in edit mode.
//   EditPencil({ ch, field, fallback, label?, kind? })
//     A labeled pencil chip (renders null outside edit mode) that opens the
//     field editor — place it next to content whose value is fed by
//     useEditable (KPIs, chart rows).
//   buildExport / parseImport / sanitizeOverrides / resolveOverride
//     Pure helpers behind the panel buttons, exposed for tests.
//
// Entering edit mode (hidden by default — a public deploy advertises nothing):
//   add `#edit` to the URL, or press Ctrl+Shift+E (both just toggle the hash;
//   the hash carries the mode across reloads). If `editPass` is configured the
//   password panel gates entry; a session unlock is remembered in
//   sessionStorage. All edit chrome (panel, dialogs) portals to document.body —
//   OUTSIDE the exportable #root tree (HANDOFF finding 5/16 rule) — and the
//   per-field pencils render only while the session is active.
//
// The panel: JSON EXPORT (downloads `{storyKey, overrides}` as
// `<storyKey>-overrides.json`), JSON IMPORT (accepts the same shape, refuses a
// mismatched storyKey, sanitizes every value), RESET (wipes drafts). Export
// refuses an empty payload (editing-contract "empty-payload guard").
/* END USAGE */

// ── Theme (lazy — never assume load order) ──────────────────────────────────
const EK_FALLBACK_THEME = {
  F: 'Archivo, system-ui, sans-serif',
  MO: '"JetBrains Mono", ui-monospace, monospace',
  INK: '#eef4fb', SUB: 'rgba(238,244,251,0.72)', DIM: 'rgba(238,244,251,0.5)',
  ACCENT: '#46c8ff', GOOD: '#37d39a', BAD: '#f0603f',
  CARD: 'rgba(9,17,28,0.96)', BRD: 'rgba(120,190,255,0.26)', CHIP_INK: '#05131f',
};
const ekTheme = (t) => t || (window.StoryKit && window.StoryKit.StoryTheme) || EK_FALLBACK_THEME;

// ── Persistence keys (namespaced per schema §7.1) ───────────────────────────
const ovKey = (storyKey) => 'story:' + storyKey + ':overrides';
const passKey = (storyKey) => 'story:' + storyKey + ':editpass';
const fieldKey = (ch, field) => ch + '.' + field;

// ── Pure helpers (exposed for tests) ────────────────────────────────────────
// Sanitize an overrides object: keep only string / finite-number values under
// sane caps. Everything else (objects, arrays, NaN, Infinity, null, functions
// from a hand-edited file) is dropped — fail-soft, never throw.
const EK_MAX_ENTRIES = 1000, EK_MAX_STR = 20000;
function sanitizeOverrides(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  let n = 0;
  for (const k of Object.keys(raw)) {
    if (n >= EK_MAX_ENTRIES) break;
    if (typeof k !== 'string' || !k) continue;
    const v = raw[k];
    if (typeof v === 'string') { if (v.length <= EK_MAX_STR) { out[k] = v; n++; } }
    else if (typeof v === 'number' && Number.isFinite(v)) { out[k] = v; n++; }
  }
  return out;
}

// Resolve one field: override wins only if it is type-compatible with the
// authored fallback. Numeric fallback ⇒ Number.isFinite guard (task rule).
function resolveOverride(overrides, ch, field, fallback) {
  const v = overrides ? overrides[fieldKey(ch, field)] : undefined;
  if (v === undefined || v === null) return fallback;
  if (typeof fallback === 'number') {
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? n : fallback;
  }
  return typeof v === 'string' ? v : String(v);
}

// Build the export payload — shape `{storyKey, overrides}` (the map-mode
// overrides export; see the divergence note vs story-schema.md §7.3's
// whole-container export in the code-review trail). Empty-payload guard:
// refuses zero overrides and a serialization that lost its markers.
function buildExport(storyKey, overrides) {
  if (!storyKey || typeof storyKey !== 'string') return { ok: false, reason: 'no-storykey', count: 0 };
  const clean = sanitizeOverrides(overrides);
  const count = Object.keys(clean).length;
  if (!count) return { ok: false, reason: 'empty', count: 0 };
  let text = '';
  try { text = JSON.stringify({ storyKey, overrides: clean }, null, 2); } catch (e) { text = ''; }
  if (!text || text.length < 24 || text.indexOf('"storyKey"') < 0 || text.indexOf('"overrides"') < 0) {
    return { ok: false, reason: 'serialize-failed', count };
  }
  return { ok: true, text, count };
}

// Parse an import: accepts exactly the export shape, refuses other stories'
// files, sanitizes every value. Returns { ok, overrides?, count?, reason? }.
function parseImport(text, storyKey) {
  let parsed = null;
  try { parsed = JSON.parse(String(text || '')); } catch (e) { return { ok: false, reason: 'not-json' }; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, reason: 'bad-shape' };
  if (typeof parsed.storyKey !== 'string' || !parsed.overrides || typeof parsed.overrides !== 'object' || Array.isArray(parsed.overrides)) {
    return { ok: false, reason: 'bad-shape' };
  }
  if (storyKey && parsed.storyKey !== storyKey) return { ok: false, reason: 'story-mismatch', foundKey: parsed.storyKey };
  const overrides = sanitizeOverrides(parsed.overrides);
  const count = Object.keys(overrides).length;
  if (!count) return { ok: false, reason: 'empty' };
  return { ok: true, overrides, count };
}

// localStorage draft I/O — corrupt JSON degrades to {} (fail-soft), an empty
// draft removes the key entirely (no residue).
function loadOverrides(storyKey) {
  try { return sanitizeOverrides(JSON.parse(localStorage.getItem(ovKey(storyKey)) || '{}')); }
  catch (e) { return {}; }
}
function saveOverrides(storyKey, ov) {
  try {
    if (!ov || !Object.keys(ov).length) localStorage.removeItem(ovKey(storyKey));
    else localStorage.setItem(ovKey(storyKey), JSON.stringify(ov));
  } catch (e) {}
}

// ── Context ─────────────────────────────────────────────────────────────────
const EditContext = React.createContext(null);
const useEditActive = () => {
  const ctx = React.useContext(EditContext);
  return !!(ctx && ctx.active);
};
function useEditable(ch, field, fallback) {
  const ctx = React.useContext(EditContext);
  if (!ctx || !ctx.active) return fallback;         // visitors never see drafts
  return resolveOverride(ctx.overrides, ch, field, fallback);
}

// ── Provider ────────────────────────────────────────────────────────────────
const hashWantsEdit = () => { try { return window.location.hash === '#edit'; } catch (e) { return false; } };
const clearEditHash = () => {
  try { window.history.replaceState(null, '', window.location.pathname + window.location.search); }
  catch (e) { try { window.location.hash = ''; } catch (e2) {} }
};
const isTypingTarget = (el) => {
  if (!el || !el.tagName) return false;
  const t = el.tagName.toUpperCase();
  return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || el.isContentEditable === true;
};

function EditProvider({ config, children }) {
  const cfg = config || {};
  const storyKey = typeof cfg.storyKey === 'string' && cfg.storyKey ? cfg.storyKey : 'story';
  const editPass = typeof cfg.editPass === 'string' ? cfg.editPass : '';
  const th = ekTheme(cfg.theme);

  const [overrides, setOverridesState] = React.useState(() => loadOverrides(storyKey));
  const [active, setActive] = React.useState(false);
  const [askPass, setAskPass] = React.useState(false);
  const [editorSpec, setEditorSpec] = React.useState(null);   // { ch, field, fallback, label, kind }
  const [msg, setMsg] = React.useState('');

  const setOverrides = React.useCallback((next) => {
    setOverridesState((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      saveOverrides(storyKey, resolved);                      // persist immediately (draft)
      return resolved;
    });
  }, [storyKey]);

  const unlockedNow = React.useCallback(() => {
    try { return sessionStorage.getItem(passKey(storyKey)) === '1'; } catch (e) { return false; }
  }, [storyKey]);

  // Enter (or request) an edit session. Password panel only when a pass is
  // configured and this session hasn't unlocked yet.
  const tryEnter = React.useCallback(() => {
    if (!editPass || unlockedNow()) { setActive(true); setAskPass(false); }
    else { setAskPass(true); }
  }, [editPass, unlockedNow]);

  const exitEdit = React.useCallback(() => {
    setActive(false); setAskPass(false); setEditorSpec(null); setMsg('');
    if (hashWantsEdit()) clearEditHash();
  }, []);

  // Mode follows the #edit hash (the hash is the single mode carrier: it
  // survives reloads and the keyboard shortcut just toggles it).
  React.useEffect(() => {
    const sync = () => {
      if (hashWantsEdit()) tryEnter();
      else { setActive(false); setAskPass(false); setEditorSpec(null); }
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [tryEnter]);

  // Ctrl+Shift+E toggles the hash (ignored while typing in a field).
  React.useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey && e.shiftKey && (e.key === 'E' || e.key === 'e'))) return;
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
      if (hashWantsEdit()) { clearEditHash(); setActive(false); setAskPass(false); setEditorSpec(null); }
      else { try { window.location.hash = 'edit'; } catch (err) {} }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submitPass = React.useCallback((value) => {
    if (value === editPass) {
      try { sessionStorage.setItem(passKey(storyKey), '1'); } catch (e) {}
      setAskPass(false); setActive(true);
      return true;
    }
    return false;
  }, [editPass, storyKey]);

  const setField = React.useCallback((ch, field, value) => {
    setOverrides((o) => ({ ...o, [fieldKey(ch, field)]: value }));
  }, [setOverrides]);
  const clearField = React.useCallback((ch, field) => {
    setOverrides((o) => {
      const n = { ...o }; delete n[fieldKey(ch, field)]; return n;
    });
  }, [setOverrides]);
  const hasField = React.useCallback((ch, field) => overrides[fieldKey(ch, field)] !== undefined, [overrides]);
  const getField = React.useCallback((ch, field, fallback) => resolveOverride(overrides, ch, field, fallback), [overrides]);
  const openEditor = React.useCallback((spec) => { setEditorSpec(spec || null); }, []);

  // Panel actions ------------------------------------------------------------
  const count = Object.keys(overrides).length;

  const doExport = React.useCallback(() => {
    const res = buildExport(storyKey, overrides);
    if (!res.ok) {
      setMsg(res.reason === 'empty' ? 'Nothing to export — no edits saved yet.' : 'Export blocked: payload failed the sanity check.');
      return;
    }
    try {
      const blob = new Blob([res.text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = storyKey + '-overrides.json';
      document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
      setMsg('Exported ' + res.count + ' override' + (res.count === 1 ? '' : 's') + '.');
    } catch (e) { setMsg('Export failed: ' + (e && e.message ? e.message : 'unknown error')); }
  }, [storyKey, overrides]);

  const doImportText = React.useCallback((text) => {
    const res = parseImport(text, storyKey);
    if (!res.ok) {
      const why = res.reason === 'not-json' ? 'not valid JSON'
        : res.reason === 'story-mismatch' ? 'file is for "' + res.foundKey + '", this story is "' + storyKey + '"'
        : res.reason === 'empty' ? 'no usable overrides in that file'
        : 'expected {storyKey, overrides}';
      setMsg('Import refused: ' + why + '.');
      return;
    }
    setOverrides(res.overrides);   // import REPLACES current drafts (deterministic restore of an export)
    setMsg('Imported ' + res.count + ' override' + (res.count === 1 ? '' : 's') + ' (replaced drafts).');
  }, [storyKey, setOverrides]);

  const doReset = React.useCallback(() => {
    if (!count) { setMsg('No drafts to reset.'); return; }
    let go = true;
    try { go = window.confirm('Wipe ' + count + ' draft override' + (count === 1 ? '' : 's') + ' from this browser? Exported JSON files are not affected.'); } catch (e) {}
    if (!go) return;
    setOverrides({});
    setMsg('Drafts wiped.');
  }, [count, setOverrides]);

  const value = React.useMemo(() => ({
    storyKey, active, overrides, theme: th, count,
    get: getField, set: setField, clear: clearField, has: hasField,
    openEditor, exitEdit,
  }), [storyKey, active, overrides, th, count, getField, setField, clearField, hasField, openEditor, exitEdit]);

  const canPortal = typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof document !== 'undefined';
  return (
    <EditContext.Provider value={value}>
      {children}
      {canPortal && askPass && ReactDOM.createPortal(
        <EkPassPanel theme={th} onSubmit={submitPass} onCancel={exitEdit}/>, document.body)}
      {canPortal && active && ReactDOM.createPortal(
        <EkPanel theme={th} storyKey={storyKey} count={count} msg={msg}
          onExport={doExport} onImportText={doImportText} onReset={doReset} onClose={exitEdit}/>, document.body)}
      {canPortal && active && editorSpec && ReactDOM.createPortal(
        <EkFieldDialog theme={th} spec={editorSpec}
          current={getField(editorSpec.ch, editorSpec.field, editorSpec.fallback)}
          overridden={hasField(editorSpec.ch, editorSpec.field)}
          onSave={(v) => {
            if (v === editorSpec.fallback) clearField(editorSpec.ch, editorSpec.field);  // back to authored ⇒ drop the override
            else setField(editorSpec.ch, editorSpec.field, v);
            setEditorSpec(null);
          }}
          onRevert={() => { clearField(editorSpec.ch, editorSpec.field); setEditorSpec(null); }}
          onCancel={() => setEditorSpec(null)}/>, document.body)}
    </EditContext.Provider>
  );
}

// ── Chrome: password panel, edit panel, field dialog (all portal-level) ─────
const ekBtn = (th, primary) => ({
  fontFamily: th.F, fontWeight: 700, fontSize: 12, color: primary ? th.CHIP_INK : th.INK,
  background: primary ? th.ACCENT : 'rgba(255,255,255,0.07)',
  border: primary ? 'none' : '1px solid ' + th.BRD,
  borderRadius: 8, padding: '8px 12px', cursor: 'pointer',
});
const ekInput = (th) => ({
  width: '100%', boxSizing: 'border-box', fontFamily: th.MO, fontSize: 13, color: th.INK,
  background: 'rgba(255,255,255,0.06)', border: '1px solid ' + th.BRD, borderRadius: 8,
  padding: '9px 11px', outline: 'none',
});

function EkPassPanel({ theme, onSubmit, onCancel }) {
  const th = ekTheme(theme);
  const [v, setV] = React.useState('');
  const [err, setErr] = React.useState(false);
  const go = () => { if (!onSubmit(v)) { setErr(true); setV(''); } };
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9900, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2,6,12,0.55)' }}
      onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}>
      <div style={{ width: 330, background: th.CARD, border: '1.5px solid ' + th.BRD, borderRadius: 14, padding: '20px 22px', boxShadow: '0 24px 70px rgba(0,0,0,0.6)' }}>
        <div style={{ fontFamily: th.MO, fontSize: 12.5, letterSpacing: '0.08em', color: th.ACCENT, marginBottom: 6 }}>OWNER EDIT MODE</div>
        <div style={{ fontFamily: th.F, fontSize: 13, lineHeight: 1.45, color: th.SUB, marginBottom: 14 }}>
          Enter the edit password. This is a <b>convenience gate for casual editing, not security</b> — it lives in the page source.
        </div>
        <form onSubmit={(e) => { e.preventDefault(); go(); }}>
          <input autoFocus type="password" value={v} placeholder="Edit password"
            onChange={(e) => { setV(e.target.value); setErr(false); }} style={ekInput(th)}/>
          {err && <div style={{ fontFamily: th.MO, fontSize: 11.5, color: th.BAD, marginTop: 8 }}>Wrong password.</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button type="submit" style={{ ...ekBtn(th, true), flex: 1 }}>UNLOCK</button>
            <button type="button" onClick={onCancel} style={{ ...ekBtn(th, false), flex: 1 }}>CANCEL</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EkPanel({ theme, storyKey, count, msg, onExport, onImportText, onReset, onClose }) {
  const th = ekTheme(theme);
  const fileRef = React.useRef(null);
  const pickFile = () => { if (fileRef.current) { fileRef.current.value = ''; fileRef.current.click(); } };
  const onFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => onImportText(String(reader.result || ''));
    reader.onerror = () => onImportText('');   // routes into the fail-soft "not valid JSON" path
    reader.readAsText(f);
  };
  const b = (label, fn, primary, title) => (
    <button onClick={fn} title={title} style={{ ...ekBtn(th, primary), width: '100%', textAlign: 'left' }}>{label}</button>
  );
  return (
    <div style={{ position: 'fixed', right: 14, top: 14, zIndex: 9800, width: 252, background: th.CARD,
      border: '1.5px solid ' + th.BRD, borderRadius: 14, padding: '15px 16px', boxShadow: '0 20px 60px rgba(0,0,0,0.55)',
      fontFamily: th.F }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <span style={{ fontFamily: th.MO, fontSize: 12, letterSpacing: '0.08em', color: th.ACCENT }}>✎ OWNER EDIT</span>
        <span style={{ fontFamily: th.MO, fontSize: 10.5, color: th.DIM }}>{storyKey}</span>
      </div>
      <div style={{ fontFamily: th.F, fontSize: 12, lineHeight: 1.45, color: th.SUB, marginBottom: 10 }}>
        Click a ✎ pencil on the page to edit that field — text and numbers. Drafts save to this browser only; visitors never see them.
      </div>
      <div style={{ fontFamily: th.MO, fontSize: 11, color: count ? th.GOOD : th.DIM, marginBottom: 10 }}>
        {count} draft override{count === 1 ? '' : 's'} in this browser
      </div>
      <div style={{ display: 'grid', gap: 7 }}>
        {b('⇩ EXPORT JSON', onExport, true, 'Download {storyKey, overrides} to commit back into the story source')}
        {b('⇪ IMPORT JSON', pickFile, false, 'Load a previously exported overrides file (replaces current drafts)')}
        {b('✕ RESET DRAFTS', onReset, false, 'Wipe draft overrides from this browser')}
        {b('CLOSE EDIT MODE', onClose, false, 'Leave edit mode (drafts stay saved)')}
      </div>
      <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} style={{ display: 'none' }}/>
      {msg && <div style={{ fontFamily: th.MO, fontSize: 11, lineHeight: 1.5, color: th.SUB, marginTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8 }}>{msg}</div>}
      <div style={{ fontFamily: th.MO, fontSize: 9.5, color: th.DIM, marginTop: 10, lineHeight: 1.5 }}>
        #edit · Ctrl+Shift+E — soft gate, not security
      </div>
    </div>
  );
}

function EkFieldDialog({ theme, spec, current, overridden, onSave, onRevert, onCancel }) {
  const th = ekTheme(theme);
  const kind = spec.kind || (typeof spec.fallback === 'number' ? 'number' : 'multiline');
  const [v, setV] = React.useState(() => String(current === undefined || current === null ? '' : current));
  const [err, setErr] = React.useState('');
  const save = () => {
    if (kind === 'number') {
      const n = parseFloat(v);
      if (!Number.isFinite(n)) { setErr('Enter a valid number.'); return; }   // Number.isFinite gate
      onSave(n);
    } else {
      onSave(String(v));
    }
  };
  const label = spec.label || (spec.ch + ' · ' + spec.field);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9900, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2,6,12,0.55)' }}
      onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}>
      <div style={{ width: 400, maxWidth: '92vw', background: th.CARD, border: '1.5px solid ' + th.BRD, borderRadius: 14, padding: '20px 22px', boxShadow: '0 24px 70px rgba(0,0,0,0.6)' }}>
        <div style={{ fontFamily: th.MO, fontSize: 12, letterSpacing: '0.08em', color: th.ACCENT, marginBottom: 3 }}>✎ EDIT FIELD</div>
        <div style={{ fontFamily: th.F, fontWeight: 700, fontSize: 15, color: th.INK, marginBottom: 12 }}>{label}</div>
        <form onSubmit={(e) => { e.preventDefault(); save(); }}>
          {kind === 'multiline'
            ? <textarea autoFocus rows={5} value={v} onChange={(e) => { setV(e.target.value); setErr(''); }} style={{ ...ekInput(th), resize: 'vertical', lineHeight: 1.45 }}/>
            : <input autoFocus type={kind === 'number' ? 'number' : 'text'} step="any" value={v}
                onChange={(e) => { setV(e.target.value); setErr(''); }} style={ekInput(th)}/>}
          {err && <div style={{ fontFamily: th.MO, fontSize: 11.5, color: th.BAD, marginTop: 8 }}>{err}</div>}
          <div style={{ fontFamily: th.MO, fontSize: 10.5, color: th.DIM, marginTop: 9, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
            Original: {String(spec.fallback)}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 13 }}>
            <button type="submit" style={{ ...ekBtn(th, true), flex: 1.2 }}>SAVE DRAFT</button>
            {overridden && <button type="button" onClick={onRevert} style={{ ...ekBtn(th, false), flex: 1 }}>REVERT</button>}
            <button type="button" onClick={onCancel} style={{ ...ekBtn(th, false), flex: 1 }}>CANCEL</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── In-story affordances (render inside the stage; visible only in edit mode) ─
function EditPencil({ ch, field, fallback, label, kind, style }) {
  const ctx = React.useContext(EditContext);
  if (!ctx || !ctx.active) return null;
  const th = ctx.theme || EK_FALLBACK_THEME;
  const overridden = ctx.has(ch, field);
  return (
    <button
      onClick={(e) => { e.stopPropagation(); ctx.openEditor({ ch, field, fallback, label, kind }); }}
      title={'Edit: ' + (label || field) + (overridden ? ' (edited)' : '')}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: th.MO, fontSize: 11.5, fontWeight: 700,
        color: overridden ? th.CHIP_INK : th.ACCENT, background: overridden ? th.ACCENT : 'rgba(70,200,255,0.1)',
        border: '1px solid ' + th.ACCENT, borderRadius: 7, padding: '3px 8px', cursor: 'pointer',
        verticalAlign: 'middle', pointerEvents: 'auto', ...(style || {}) }}>
      ✎{label ? ' ' + label : ''}
    </button>
  );
}

// Text-bearing wrapper: renders the effective value, appends a pencil in edit
// mode. `as` picks the tag (default span). For KPI/chart NUMBERS prefer
// useEditable for the value + a labeled EditPencil placed nearby.
function Editable({ ch, field, fallback, label, kind, as, style, pencil = true }) {
  const ctx = React.useContext(EditContext);
  const active = !!(ctx && ctx.active);
  const value = active ? resolveOverride(ctx.overrides, ch, field, fallback) : fallback;
  const Tag = as || 'span';
  return (
    <Tag style={style}>
      {value}
      {active && pencil ? <React.Fragment>{' '}<EditPencil ch={ch} field={field} fallback={fallback} label={label} kind={kind}/></React.Fragment> : null}
    </Tag>
  );
}

// ── Expose ──────────────────────────────────────────────────────────────────
const EditKit = {
  EditProvider, EditContext, useEditable, useEditActive,
  Editable, EditPencil,
  sanitizeOverrides, resolveOverride, buildExport, parseImport,
};
window.EditKit = EditKit;
Object.assign(window, EditKit);
