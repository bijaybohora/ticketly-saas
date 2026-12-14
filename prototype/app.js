/**
 * Ticketly UI prototype (throwaway). Plain JS, no build step: open index.html directly.
 *
 * It fakes what the backend will do so every UI state can be reviewed:
 *  - seat state lives on the seat itself (AVAILABLE | HELD | BOOKED + heldBy + holdExpiresAt)
 *  - an expired hold counts as available (lazy expiry, same rule as the real hold query)
 *  - prices are always computed from the tier, never from the "request"
 */
(function () {
  const { EVENTS, HOLD_MS } = window.PROTO;
  const STORE_KEY = 'ticketly-proto-v2';
  const USERS = [
    { id: 'alice', name: 'Alice' },
    { id: 'bob', name: 'Bob' },
    { id: 'carol', name: 'Carol' },
  ];

  /* ---------- state ---------- */
  function initState() {
    return { seats: window.PROTO.buildSeats(), user: 'alice', bookings: [], failNext: false, offset: 0 };
  }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY));
      // Discard saved state if the prototype data changed shape (every seat id must still exist).
      const valid = raw && raw.seats && EVENTS.every((ev) => ev.tiers.every((t) => t.seatIds.every((id) => raw.seats[id])));
      return valid ? raw : null;
    } catch (e) {
      return null;
    }
  }
  let S = load() || initState();
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));

  const ui = { tools: false, sheet: false, paying: false, toasts: [], selection: {}, section: {} };
  let toastId = 0;

  const now = () => Date.now() + S.offset;
  const eventById = (id) => EVENTS.find((e) => e.id === id);
  const tierById = (id) => EVENTS.flatMap((e) => e.tiers).find((t) => t.id === id);
  const userName = (id) => (USERS.find((u) => u.id === id) || {}).name || id;

  /* ---------- formatting ---------- */
  const usd = (cents) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  const fmtDate = (ms) =>
    new Date(ms).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
    ' \u00b7 ' +
    new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const fmtClock = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  /* ---------- icons (feather-style, stroke) ---------- */
  const ICONS = {
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    trophy: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
    mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/><line x1="13" y1="5" x2="13" y2="19"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  };
  const icon = (name, cls) =>
    '<svg class="' + (cls || 'h-4 w-4') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    ICONS[name] + '</svg>';

  /* ---------- seat helpers ---------- */
  /** 'available' | 'mine' (held by me) | 'held' (by someone else) | 'booked'. Expired hold == available. */
  function seatState(seat) {
    if (seat.status === 'BOOKED') return 'booked';
    if (seat.status === 'HELD' && seat.holdExpiresAt > now()) return seat.heldBy === S.user ? 'mine' : 'held';
    return 'available';
  }
  const selKey = (eventId) => S.user + ':' + eventId;
  const selection = (eventId) => (ui.selection[selKey(eventId)] = ui.selection[selKey(eventId)] || new Set());

  function myHold(eventId) {
    const seats = Object.values(S.seats).filter((s) => s.eventId === eventId && seatState(s) === 'mine');
    if (!seats.length) return null;
    return { eventId, seats, expiresAt: Math.min.apply(null, seats.map((s) => s.holdExpiresAt)) };
  }
  function anyMyHold() {
    for (const ev of EVENTS) {
      const h = myHold(ev.id);
      if (h) return h;
    }
    return null;
  }
  function tierStats(tier) {
    const seats = tier.seatIds.map((id) => S.seats[id]);
    return { total: seats.length, available: seats.filter((s) => seatState(s) === 'available').length };
  }
  function eventStats(ev) {
    return ev.tiers.reduce(
      (acc, t) => {
        const st = tierStats(t);
        acc.available += st.available;
        acc.total += st.total;
        return acc;
      },
      { available: 0, total: 0 }
    );
  }
  /** Groups seats by tier and prices them from the tier (server-authoritative pricing). */
  function priceLines(seats) {
    const by = {};
    seats.forEach((s) => {
      const t = tierById(s.tierId);
      by[t.id] = by[t.id] || { tier: t, seats: [], cents: 0 };
      by[t.id].seats.push(s);
      by[t.id].cents += t.priceCents;
    });
    const lines = Object.values(by);
    return { lines, totalCents: lines.reduce((a, l) => a + l.cents, 0) };
  }
  function releaseSeats(seats) {
    seats.forEach((s) => {
      S.seats[s.id].status = 'AVAILABLE';
      S.seats[s.id].heldBy = null;
      S.seats[s.id].holdExpiresAt = null;
    });
  }

  /* ---------- demo: simulate how full an event is (prototype only) ---------- */
  function hash01(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return (h >>> 0) / 4294967296;
  }
  function setDemand(ev, kind) {
    const base = { plenty: 0.7, filling: 0.25, almost: 0.06, sold: 0 }[kind];
    const fresh = window.PROTO.buildSeats();
    ev.tiers.forEach((t) => {
      const groups = t.sections ? t.sections.map((x) => x.seatIds) : [t.seatIds];
      groups.forEach((ids, gi) => {
        const mult = 0.35 + hash01(t.id + gi) * 1.3; // each section/tier fills at a different pace
        ids.forEach((id) => {
          const seat = S.seats[id];
          if (seat.status === 'HELD' && seat.holdExpiresAt > now()) return; // live holds stay
          if (seat.status === 'BOOKED' && seat.heldBy) return; // keep real purchases made in this demo
          if (kind === 'default') {
            S.seats[id] = fresh[id];
            return;
          }
          seat.status = hash01(id) < Math.min(1, base * mult) ? 'AVAILABLE' : 'BOOKED';
          seat.heldBy = null;
          seat.holdExpiresAt = null;
        });
      });
    });
  }

  /* ---------- toasts ---------- */
  function toast(kind, title, body, ms) {
    const id = ++toastId;
    ui.toasts.push({ id, kind, title, body });
    setTimeout(() => {
      ui.toasts = ui.toasts.filter((t) => t.id !== id);
      renderToasts();
    }, ms || 4500);
    renderToasts();
  }
  function renderToasts() {
    const el = document.getElementById('toasts');
    if (!el) return;
    el.innerHTML = ui.toasts
      .map((t) => {
        const tone =
          t.kind === 'error' ? ['bg-rose-50 text-rose-600 ring-rose-200', 'alert'] : t.kind === 'success' ? ['bg-mint-50 text-mint-700 ring-mint-200', 'check'] : ['bg-brand-50 text-brand-600 ring-brand-200', 'clock'];
        return (
          '<div class="toast-in flex items-start gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-200">' +
          '<span class="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full ring-1 ' + tone[0] + '">' + icon(tone[1], 'h-4 w-4') + '</span>' +
          '<div class="min-w-0"><p class="text-sm font-semibold text-ink">' + t.title + '</p>' +
          (t.body ? '<p class="mt-0.5 text-sm text-slate-500">' + t.body + '</p>' : '') + '</div></div>'
        );
      })
      .join('');
  }

  /* ---------- shared UI pieces ---------- */
  function header() {
    const route = currentRoute();
    const navLink = (href, label, active, badge) =>
      '<a href="' + href + '" class="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition sm:px-3.5 ' +
      (active ? 'bg-brand-50 text-brand-600' : 'text-slate-500 hover:text-ink') + '">' + label +
      (badge ? '<span class="ml-1.5 rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">' + badge + '</span>' : '') + '</a>';
    const myCount = S.bookings.filter((b) => b.userId === S.user).length;
    const switcher = USERS.map((u) => {
      const active = u.id === S.user;
      return (
        '<button data-action="user" data-id="' + u.id + '" title="Act as ' + u.name + '" class="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium transition ' +
        (active ? 'bg-white text-ink shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-ink') + '">' +
        '<span class="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ' + (active ? 'bg-brand-gradient text-white' : 'bg-slate-200 text-slate-500') + '">' + u.name[0] + '</span>' +
        '<span class="hidden sm:inline">' + u.name + '</span></button>'
      );
    }).join('');
    return (
      '<header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur">' +
      '<div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">' +
      '<div class="flex items-center gap-2 sm:gap-6">' +
      '<a href="#/" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow">' + icon('ticket', 'h-5 w-5') + '</span>' +
      '<span class="hidden text-lg font-extrabold tracking-tight sm:inline">Ticket<span class="text-brand-gradient">ly</span></span></a>' +
      '<nav class="flex items-center gap-1">' + navLink('#/', 'Events', route.name === 'home' || route.name === 'event' || route.name === 'checkout') + navLink('#/bookings', 'Bookings', route.name === 'bookings', myCount || '') + '</nav></div>' +
      '<div class="flex items-center gap-3"><span class="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500 md:inline" title="All prices are shown in USD">USD</span>' +
      '<div class="flex items-center gap-0.5 rounded-full bg-slate-100 p-1" role="group" aria-label="Mock user switcher">' + switcher + '</div></div></div></header>'
    );
  }

  function holdBanner(hold) {
    const ev = eventById(hold.eventId);
    return (
      '<div class="pulse-soft mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:flex-row sm:items-center">' +
      '<div class="flex items-center gap-3"><span class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-gradient text-white">' + icon('lock', 'h-5 w-5') + '</span>' +
      '<div><p class="text-sm font-semibold text-ink">You are holding ' + hold.seats.length + ' seat' + (hold.seats.length > 1 ? 's' : '') + ' for ' + ev.name + '</p>' +
      '<p class="text-sm text-slate-500">Time left to pay: <span class="font-semibold tabular-nums text-brand-600" data-countdown data-expires="' + hold.expiresAt + '">' + fmtClock(hold.expiresAt - now()) + '</span></p></div></div>' +
      '<a href="#/checkout/' + ev.id + '" class="rounded-xl bg-brand-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:opacity-95">Continue to checkout</a></div>'
    );
  }

  function tools() {
    const open = ui.tools;
    return (
      '<div class="fixed bottom-24 left-4 z-40 lg:bottom-4">' +
      (open
        ? '<div class="toast-in mb-3 w-72 rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-200">' +
          '<p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Demo tools (prototype only)</p>' +
          '<div class="mt-3 space-y-2 text-sm">' +
          '<button data-action="ff" class="w-full rounded-xl bg-slate-100 px-3 py-2 text-left font-medium text-ink hover:bg-slate-200">Fast-forward clock 60s</button>' +
          '<div class="rounded-xl bg-slate-100 p-2"><p class="px-1 pb-1.5 text-xs font-semibold text-slate-500">Simulate demand (this event)</p><div class="grid grid-cols-2 gap-1.5">' +
          [['plenty', 'Plenty'], ['filling', 'Filling fast'], ['almost', 'Almost gone'], ['sold', 'Sold out'], ['default', 'Reset (3 free)']].map((k) => '<button data-action="demand" data-kind="' + k[0] + '" class="rounded-lg bg-white px-2 py-1.5 text-xs font-semibold text-ink ring-1 ring-slate-200 hover:bg-brand-50">' + k[1] + '</button>').join('') + '</div></div>' +
          '<button data-action="rival" class="w-full rounded-xl bg-slate-100 px-3 py-2 text-left font-medium text-ink hover:bg-slate-200">A rival grabs one of my selected seats</button>' +
          '<label class="flex cursor-pointer items-center justify-between rounded-xl bg-slate-100 px-3 py-2 font-medium text-ink"><span>Fail next payment</span><input type="checkbox" data-action="failnext" ' + (S.failNext ? 'checked' : '') + ' class="h-4 w-4 accent-blue-600" /></label>' +
          '<button data-action="reset" class="w-full rounded-xl border border-rose-200 px-3 py-2 text-left font-medium text-rose-600 hover:bg-rose-50">Reset demo data</button></div>' +
          '<p class="mt-3 text-xs leading-relaxed text-slate-400">Switch users in the header to see a seat held by someone else. Without the toggle, ~10% of payments fail at random.</p></div>'
        : '') +
      '<button data-action="tools" class="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-card ring-1 ring-slate-200 hover:text-ink">' + icon('sliders') + 'Demo tools</button></div>'
    );
  }

  /* ---------- pages ---------- */
  function homePage() {
    const hold = anyMyHold();
    const cards = EVENTS.map((ev) => {
      const st = eventStats(ev);
      const sold = st.available === 0;
      const evLevel = levelOf(st.available, st.total);
      const from = Math.min.apply(null, ev.tiers.map((t) => t.priceCents));
      const chips = ev.tiers
        .map((t) => '<span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">' + t.name + ' <span class="font-semibold text-ink">' + usd(t.priceCents) + '</span></span>')
        .join('');
      return (
        '<a href="#/event/' + ev.id + '" class="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-glow">' +
        '<div class="relative h-36 overflow-hidden" style="background:' + ev.gradient + '">' +
        '<span class="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/15"></span><span class="absolute -bottom-12 left-6 h-32 w-32 rounded-full bg-white/10"></span>' +
        '<span class="absolute bottom-4 left-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-brand-600 shadow-sm">' + icon(ev.icon, 'h-5 w-5') + '</span>' +
        '<span class="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold" style="color:' + LEVELS[evLevel].text + '">' + (sold ? 'Sold out' : (evLevel === 'ok' ? '' : LEVELS[evLevel].label + ' \u00b7 ') + st.available + ' left') + '</span>' +
        '</div><div class="flex flex-1 flex-col p-5">' +
        '<h3 class="text-lg font-bold tracking-tight text-ink">' + ev.name + '</h3>' +
        '<p class="mt-2 flex items-center gap-1.5 text-sm text-slate-500">' + icon('pin', 'h-4 w-4 text-slate-400') + ev.venue + '</p>' +
        '<p class="mt-1 flex items-center gap-1.5 text-sm text-slate-500">' + icon('clock', 'h-4 w-4 text-slate-400') + fmtDate(ev.startsAt) + '</p>' +
        '<div class="mt-4 flex flex-wrap gap-1.5">' + chips + '</div>' +
        '<div class="mt-auto flex items-end justify-between pt-5"><div><p class="text-xs text-slate-400">From</p><p class="text-xl font-extrabold text-ink">' + usd(from) + '</p></div>' +
        '<span class="rounded-xl px-4 py-2 text-sm font-semibold ' + (sold ? 'bg-slate-100 text-slate-400' : 'bg-brand-gradient text-white shadow-glow') + '">' + (sold ? 'Unavailable' : 'Select seats') + '</span></div></div></a>'
      );
    }).join('');
    return (
      '<section class="relative overflow-hidden border-b border-slate-200/70 bg-white">' +
      '<div class="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-100 blur-3xl"></div><div class="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-mint-100/70 blur-3xl"></div>' +
      '<div class="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"><span class="inline-flex items-center gap-2 rounded-full bg-mint-50 px-3 py-1 text-xs font-semibold text-mint-700 ring-1 ring-mint-200">Live seat availability</span>' +
      '<h1 class="mt-4 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Pick your seat. <span class="text-brand-gradient">We hold it for 3 minutes.</span></h1>' +
      '<p class="mt-4 max-w-xl text-base text-slate-500">Choose exact seats, lock them while you pay, and never worry about someone else booking the same one. All prices in USD.</p></div></section>' +
      '<div class="mx-auto max-w-6xl px-4 py-10 sm:px-6">' + (hold ? holdBanner(hold) : '') +
      '<div class="mb-5 flex items-end justify-between"><h2 class="text-xl font-bold tracking-tight">Upcoming events</h2><p class="text-sm text-slate-400">' + EVENTS.length + ' events</p></div>' +
      '<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">' + cards + '</div></div>'
    );
  }

  function legend() {
    const item = (cls, label) => '<span class="flex items-center gap-2 text-xs font-medium text-slate-500"><span class="seat ' + cls + ' !h-5 !w-5 !rounded-md !text-[0px]" style="width:20px;aspect-ratio:1"></span>' + label + '</span>';
    return '<div class="flex flex-wrap items-center gap-x-5 gap-y-2">' + item('seat-available', 'Available') + item('seat-selected', 'Selected') + item('seat-mine', 'Held by you') + item('seat-held', 'Held by someone') + item('seat-booked', 'Booked') + '</div>';
  }


  /* ---------- venue maps ---------- */
  function seatBtn(id, sel, tier, style) {
    const s = S.seats[id];
    const state = seatState(s);
    const isSel = sel.has(id) && state === 'available';
    const cls = isSel ? 'seat-selected' : 'seat-' + state;
    const disabled = state === 'booked' || state === 'held' || state === 'mine';
    const where = s.rowLabel ? 'Row ' + s.rowLabel + ', seat ' + s.n : s.label;
    const title = where + ' \u00b7 ' + usd(tier.priceCents) + ' \u00b7 ' + (isSel ? 'Selected' : state === 'available' ? 'Available' : state === 'mine' ? 'Held by you' : state === 'held' ? 'Held by ' + userName(s.heldBy) : 'Booked');
    return '<button class="seat ' + cls + '" ' + (style ? 'style="' + style + '" ' : '') + (disabled ? 'disabled aria-disabled="true"' : 'data-action="seat" data-seat="' + id + '"') + ' title="' + title + '" aria-label="' + title + '" aria-pressed="' + isSel + '">' + s.n + '</button>';
  }

  /* Availability levels. Used for sections, tiers and event badges so "going fast" is visible everywhere. */
  const LEVELS = {
    ok: { label: 'Available', stroke: '#10B981', fill: null, text: '#047857', chip: 'bg-mint-50 text-mint-700 ring-mint-200', bar: '#10B981' },
    filling: { label: 'Filling fast', stroke: '#F59E0B', fill: '#FFFBEB', text: '#B45309', chip: 'bg-amber-50 text-amber-700 ring-amber-200', bar: '#F59E0B' },
    almost: { label: 'Almost gone', stroke: '#F97316', fill: '#FFEDD5', text: '#C2410C', chip: 'bg-orange-50 text-orange-700 ring-orange-200', bar: '#F97316' },
    sold: { label: 'Sold out', stroke: '#F43F5E', fill: '#FFE4E6', text: '#BE123C', chip: 'bg-rose-50 text-rose-600 ring-rose-200', bar: '#F43F5E' },
  };
  function levelOf(available, total) {
    if (available === 0) return 'sold';
    const p = available / total;
    return p <= 0.1 ? 'almost' : p <= 0.35 ? 'filling' : 'ok';
  }
  const levelChip = (lv, text) => '<span class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ' + LEVELS[lv].chip + '">' + (text || LEVELS[lv].label) + '</span>';
  function levelLegend() {
    return '<div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">' +
      ['ok', 'filling', 'almost', 'sold'].map((k) => '<span class="flex items-center gap-2 text-xs font-medium text-slate-500"><span class="h-3.5 w-3.5 rounded-md border-2" style="border-color:' + LEVELS[k].stroke + ';background:' + (LEVELS[k].fill || '#fff') + '"></span>' + LEVELS[k].label + '</span>').join('') + '</div>';
  }

  /** Simple layout: stage banner, legend, and one flat seat grid per tier. */
  function flatMap(ev, sel) {
    const tiers = ev.tiers
      .map((t) => {
        const st = tierStats(t);
        const lv = levelOf(st.available, st.total);
        const pct = Math.round((st.available / st.total) * 100);
        return (
          '<section class="rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200/70 sm:p-6">' +
          '<div class="flex flex-wrap items-center justify-between gap-3"><div><h3 class="flex items-center gap-2 text-base font-bold text-ink">' + t.name + ' ' + levelChip(lv) + '</h3>' +
          '<p class="mt-0.5 text-sm text-slate-400">' + st.available + ' of ' + st.total + ' available</p></div>' +
          '<div class="text-right"><p class="text-xl font-extrabold text-ink">' + usd(t.priceCents) + '</p><p class="text-xs text-slate-400">per seat</p></div></div>' +
          '<div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><div class="h-full rounded-full" style="width:' + Math.max(pct, st.available ? 2 : 0) + '%;background:' + LEVELS[lv].bar + '"></div></div>' +
          '<div class="seat-grid mt-5">' + t.seatIds.map((id) => seatBtn(id, sel, t)).join('') + '</div></section>'
        );
      })
      .join('<div class="h-5"></div>');
    return '<div class="mb-6 rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200/70"><div class="stage">' + ev.focal + '</div><div class="mt-5">' + legend() + '</div></div>' + tiers;
  }

  /* ----- venue geometry: where a section sits on the overview map for each layout type ----- */
  const rad = (d) => (d * Math.PI) / 180;
  const pt = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  const GEOM = {
    // Seating fans out below a stage at the top.
    auditorium: {
      viewBox: '0 0 800 480',
      pos: (r, deg) => [400 + r * Math.cos(rad(deg)), -20 + r * Math.sin(rad(deg))],
      path(r1, r2, a1, a2) {
        r1 += 3; r2 -= 3; a1 += 1.4; a2 -= 1.4;
        return 'M' + pt(this.pos(r1, a1)) + ' L' + pt(this.pos(r2, a1)) + ' A' + r2 + ' ' + r2 + ' 0 0 1 ' + pt(this.pos(r2, a2)) + ' L' + pt(this.pos(r1, a2)) + ' A' + r1 + ' ' + r1 + ' 0 0 0 ' + pt(this.pos(r1, a1)) + ' Z';
      },
      backdrop: (ev) =>
        '<defs><linearGradient id="stg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563EB"/><stop offset="1" stop-color="#38BDF8"/></linearGradient></defs>' +
        '<path d="M310 0 H490 L520 58 Q400 74 280 58 Z" fill="url(#stg)"/><text x="400" y="36" text-anchor="middle" font-size="14" font-weight="800" letter-spacing="5" fill="#fff">' + ev.focal.toUpperCase() + '</text>',
    },
    // Oval stands around a pitch. Rings are ellipses (aspect K); angle 0 = east, 90 = south.
    stadium: {
      viewBox: '0 0 800 580',
      K: 0.62,
      pos(r, deg) { return [400 + r * Math.cos(rad(deg)), 290 + this.K * r * Math.sin(rad(deg))]; },
      path(r1, r2, a1, a2) {
        r1 += 2; r2 -= 2; a1 += 1.6; a2 -= 1.6;
        const K = this.K;
        return 'M' + pt(this.pos(r1, a1)) + ' L' + pt(this.pos(r2, a1)) + ' A' + r2 + ' ' + (K * r2).toFixed(1) + ' 0 0 1 ' + pt(this.pos(r2, a2)) + ' L' + pt(this.pos(r1, a2)) + ' A' + r1 + ' ' + (K * r1).toFixed(1) + ' 0 0 0 ' + pt(this.pos(r1, a1)) + ' Z';
      },
      backdrop: (ev) =>
        '<ellipse cx="400" cy="290" rx="140" ry="87" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="2"/>' +
        '<rect x="318" y="244" width="164" height="92" rx="4" fill="none" stroke="#6EE7B7" stroke-width="1.5"/><line x1="400" y1="244" x2="400" y2="336" stroke="#6EE7B7" stroke-width="1.5"/>' +
        '<circle cx="400" cy="290" r="16" fill="none" stroke="#6EE7B7" stroke-width="1.5"/><rect x="318" y="270" width="22" height="40" fill="none" stroke="#6EE7B7" stroke-width="1.5"/><rect x="460" y="270" width="22" height="40" fill="none" stroke="#6EE7B7" stroke-width="1.5"/>' +
        '<text x="400" y="294" text-anchor="middle" font-size="12" font-weight="800" letter-spacing="4" fill="#10B981" opacity=".7">' + ev.focal.toUpperCase() + '</text>',
    },
  };

  function findSection(ev, id) {
    for (const t of ev.tiers) for (const sec of t.sections || []) if (sec.id === id) return { tier: t, sec };
    return null;
  }
  const secStats = (sec, sel) => ({
    total: sec.seatIds.length,
    available: sec.seatIds.filter((id) => seatState(S.seats[id]) === 'available').length,
    selected: sec.seatIds.filter((id) => sel.has(id) && seatState(S.seats[id]) === 'available').length,
  });

  /** Sectioned layouts (auditorium, stadium): venue overview -> section view (rows and seats). */
  function sectionedMap(ev, sel) {
    const current = ui.section[ev.id] && findSection(ev, ui.section[ev.id]);
    return current ? sectionView(ev, sel, current.tier, current.sec) : venueOverview(ev, sel);
  }

  function venueOverview(ev, sel) {
    const g = GEOM[ev.layout];
    const sectors = ev.tiers
      .map((t) =>
        t.sections
          .map((sec) => {
            const st = secStats(sec, sel);
            const lv = levelOf(st.available, st.total);
            const L = LEVELS[lv];
            const am = (sec.angle[0] + sec.angle[1]) / 2;
            const rm = (t.ring[0] + t.ring[1]) / 2;
            const c = g.pos(rm, am);
            const b = g.pos(t.ring[0] + 14, am);
            const badge = st.selected
              ? '<circle cx="' + b[0].toFixed(1) + '" cy="' + b[1].toFixed(1) + '" r="10" fill="#2563EB" stroke="#fff" stroke-width="2"/><text x="' + b[0].toFixed(1) + '" y="' + (b[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">' + st.selected + '</text>'
              : '';
            const sub = lv === 'sold' ? 'sold out' : st.available + ' left';
            const label = t.compact
              ? '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="' + L.text + '">' + sec.code + ' \u00b7 ' + (lv === 'sold' ? 'sold' : st.available) + '</text>'
              : '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] - 2).toFixed(1) + '" text-anchor="middle" font-size="14" font-weight="800" fill="' + (lv === 'sold' ? L.text : '#0F172A') + '">' + sec.code + '</text>' +
                '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 13).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + L.text + '">' + sub + '</text>';
            return (
              '<g class="sec" data-action="section" data-section="' + sec.id + '" tabindex="0" role="button" aria-label="' + sec.name + ', ' + L.label + ', ' + st.available + ' seats available, ' + usd(t.priceCents) + '">' +
              '<path d="' + g.path(t.ring[0], t.ring[1], sec.angle[0], sec.angle[1]) + '" fill="' + (L.fill || t.tint) + '" stroke="' + L.stroke + '" stroke-width="' + (lv === 'ok' ? 2 : 2.5) + '"' + (lv === 'sold' ? ' stroke-dasharray="5 3"' : '') + '/>' +
              label + badge + '</g>'
            );
          })
          .join('')
      )
      .join('');
    const tierLegend = ev.tiers
      .map((t) => '<span class="flex items-center gap-2 text-xs font-medium text-slate-500"><span class="h-4 w-4 rounded-md ring-1 ring-slate-300" style="background:' + t.tint + '"></span>' + t.name + ' <span class="font-bold text-ink">' + usd(t.priceCents) + '</span></span>')
      .join('');
    return (
      '<div class="rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200/70 sm:p-6">' +
      '<div class="flex flex-wrap items-center justify-between gap-2"><div><h2 class="text-base font-bold">Choose a section</h2><p class="text-sm text-slate-400">Tap a section to pick your seats. Colour shows how fast it is filling.</p></div></div>' +
      '<svg viewBox="' + g.viewBox + '" class="mx-auto mt-3 w-full max-w-3xl" role="group" aria-label="Venue map">' + g.backdrop(ev) + sectors + '</svg>' +
      '<div class="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">' + tierLegend + '</div>' +
      '<div class="mt-3 border-t border-slate-100 pt-3">' + levelLegend() + '</div></div>'
    );
  }

  function sectionView(ev, sel, tier, sec) {
    const maxOff = Math.round(Math.pow((sec.perRow - 1) / 2, 2) * 0.9);
    const rows = sec.grid
      .map((row, r) => {
        const seats = row
          .map((id, i) => {
            const off = Math.round(Math.pow(i - (sec.perRow - 1) / 2, 2) * 0.9); // rows curve around the stage / pitch
            return seatBtn(id, sel, tier, 'width:clamp(20px,5.4vw,40px);flex:none;margin-top:' + (maxOff - off) + 'px');
          })
          .join('');
        const lbl = '<span class="w-4 flex-none text-center text-xs font-semibold text-slate-400" style="padding-top:' + maxOff + 'px">' + window.PROTO.rowLabel(r) + '</span>';
        return '<div class="flex items-start justify-center gap-1 sm:gap-2">' + lbl + '<div class="flex items-start gap-1 sm:gap-2">' + seats + '</div>' + lbl + '</div>';
      })
      .join('<div class="h-1"></div>');
    const pills = ev.tiers
      .flatMap((t) => t.sections)
      .map((x) => {
        const xs = secStats(x, sel);
        const lv = levelOf(xs.available, xs.total);
        const active = x.id === sec.id;
        const L = LEVELS[lv];
        return '<button data-action="section" data-section="' + x.id + '" class="flex-none rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ' + (active ? 'bg-brand-gradient text-white shadow-glow ring-transparent' : L.chip) + '">' + x.code + (xs.available ? ' \u00b7 ' + xs.available : ' \u00b7 sold') + '</button>';
      })
      .join('');
    const st = secStats(sec, sel);
    const lv = levelOf(st.available, st.total);
    return (
      '<div class="rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200/70 sm:p-6">' +
      '<button data-action="section" data-section="" class="mb-4 inline-flex items-center gap-2 text-sm font-medium text-brand-600 hover:underline">' + icon('back') + 'Venue map</button>' +
      '<div class="flex flex-wrap items-start justify-between gap-3"><div><h2 class="flex flex-wrap items-center gap-2 text-lg font-bold text-ink">' + sec.name + ' ' + levelChip(lv) + '</h2><p class="mt-0.5 text-sm text-slate-400">' + tier.name + ' \u00b7 ' + st.available + ' of ' + st.total + ' seats available</p></div>' +
      '<div class="text-right"><p class="text-xl font-extrabold text-ink">' + usd(tier.priceCents) + '</p><p class="text-xs text-slate-400">per seat</p></div></div>' +
      '<div class="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">' + pills + '</div>' +
      '<div class="mx-auto mt-6 max-w-md"><div class="stage !h-9 !text-[11px]">' + ev.focal + ' this way</div></div>' +
      (lv === 'sold' ? '<p class="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-center text-sm font-medium text-rose-600">This section is sold out. Try another section above.</p>' : '') +
      '<div class="mt-6 overflow-x-auto"><div class="mx-auto w-fit space-y-0">' + rows + '</div></div>' +
      '<div class="mt-6 border-t border-slate-100 pt-4">' + legend() + '</div></div>'
    );
  }

  function eventPage(ev) {
    const sel = selection(ev.id);
    const hold = myHold(ev.id);
    const selectedSeats = [...sel].map((id) => S.seats[id]).filter((s) => s && seatState(s) === 'available');

    const venueMap = GEOM[ev.layout] ? sectionedMap(ev, sel) : flatMap(ev, sel);

    // Order summary (desktop sticky aside, mobile bottom sheet)
    const { lines, totalCents } = priceLines(selectedSeats);
    let summaryBody;
    if (hold) {
      const hp = priceLines(hold.seats);
      summaryBody =
        '<div class="rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200"><p class="flex items-center gap-2 text-sm font-semibold text-brand-700">' + icon('lock') + 'Seats on hold</p>' +
        '<p class="mt-1 text-3xl font-extrabold tabular-nums text-brand-600" data-countdown data-expires="' + hold.expiresAt + '">' + fmtClock(hold.expiresAt - now()) + '</p>' +
        '<p class="mt-1 text-xs text-slate-500">' + hold.seats.length + (hold.seats.length > 1 ? ' seats' : ' seat') + ' \u00b7 ' + usd(hp.totalCents) + '</p></div>' +
        '<a href="#/checkout/' + ev.id + '" class="mt-4 block rounded-xl bg-brand-gradient px-4 py-3 text-center text-sm font-semibold text-white shadow-glow">Continue to checkout</a>' +
        '<button data-action="release" data-event="' + ev.id + '" class="mt-2 w-full rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100">Release seats</button>';
    } else if (!selectedSeats.length) {
      summaryBody =
        '<div class="rounded-2xl border border-dashed border-slate-200 p-6 text-center"><span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-mint-50 text-mint-600">' + icon('ticket', 'h-5 w-5') + '</span>' +
        '<p class="mt-3 text-sm font-semibold text-ink">No seats selected</p><p class="mt-1 text-sm text-slate-400">Tap green seats on the map to add them.</p></div>';
    } else {
      summaryBody =
        '<div class="space-y-3">' +
        lines
          .map((l) => '<div class="rounded-2xl bg-slate-50 p-3.5"><div class="flex items-center justify-between text-sm"><span class="font-semibold text-ink">' + l.tier.name + ' <span class="font-normal text-slate-400">x ' + l.seats.length + '</span></span><span class="font-semibold text-ink">' + usd(l.cents) + '</span></div>' +
            '<div class="mt-2 flex flex-wrap gap-1.5">' + l.seats.map((s) => '<span class="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-brand-600 ring-1 ring-brand-200">' + s.label + '</span>').join('') + '</div></div>')
          .join('') +
        '</div><div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4"><span class="text-sm text-slate-500">Total</span><span class="text-2xl font-extrabold text-ink">' + usd(totalCents) + '</span></div>' +
        '<button data-action="hold" data-event="' + ev.id + '" class="mt-4 w-full rounded-xl bg-brand-gradient px-4 py-3 text-sm font-semibold text-white shadow-glow transition hover:opacity-95">Hold seats for 3:00</button>' +
        '<button data-action="clear" data-event="' + ev.id + '" class="mt-2 w-full rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100">Clear selection</button>' +
        '<p class="mt-3 text-xs leading-relaxed text-slate-400">Seats are locked for 3 minutes while you pay. The final price is calculated on our server.</p>';
    }
    const summary =
      '<div class="rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200/70"><h3 class="mb-4 text-base font-bold">Your selection</h3>' + summaryBody + '</div>';

    // Mobile bottom bar
    const barCount = hold ? hold.seats.length : selectedSeats.length;
    const barTotal = hold ? priceLines(hold.seats).totalCents : totalCents;
    const mobileBar = barCount
      ? '<div class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur lg:hidden"><div class="mx-auto flex max-w-xl items-center gap-3">' +
        '<button data-action="sheet" class="flex-1 text-left"><p class="text-xs text-slate-400">' + barCount + ' seat' + (barCount > 1 ? 's' : '') + (hold ? ' on hold' : '') + ' \u00b7 tap for details</p><p class="text-lg font-extrabold">' + usd(barTotal) + '</p></button>' +
        (hold
          ? '<a href="#/checkout/' + ev.id + '" class="rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-glow">Checkout</a>'
          : '<button data-action="hold" data-event="' + ev.id + '" class="rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-glow">Hold seats</button>') +
        '</div></div>'
      : '';
    const sheet = ui.sheet
      ? '<div class="fixed inset-0 z-[45] lg:hidden"><div data-action="sheet" class="absolute inset-0 bg-slate-900/30"></div><div class="toast-in absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-card"><div class="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200"></div>' + summary + '</div></div>'
      : '';

    return (
      '<div class="mx-auto max-w-6xl px-4 py-8 sm:px-6">' +
      '<a href="#/" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-ink">' + icon('back') + 'All events</a>' +
      '<div class="mb-6 overflow-hidden rounded-3xl p-6 text-white sm:p-8" style="background:' + ev.gradient + '">' +
      '<div class="flex items-center gap-3"><span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-brand-600">' + icon(ev.icon, 'h-5 w-5') + '</span><div>' +
      '<h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">' + ev.name + '</h1>' +
      '<p class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/90"><span class="inline-flex items-center gap-1.5">' + icon('pin') + ev.venue + '</span><span class="inline-flex items-center gap-1.5">' + icon('clock') + fmtDate(ev.startsAt) + '</span></p></div></div></div>' +
      (hold ? '<div class="lg:hidden">' + holdBanner(hold) + '</div>' : '') +
      '<div class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"><div class="min-w-0">' + venueMap + '</div>' +
      '<aside class="hidden lg:block"><div class="sticky top-24">' + summary + '</div></aside></div></div>' + mobileBar + sheet
    );
  }

  function ringSvg(remaining) {
    const C = 2 * Math.PI * 54;
    const off = C * (1 - Math.max(0, Math.min(1, remaining / HOLD_MS)));
    return (
      '<svg viewBox="0 0 120 120" class="h-40 w-40 -rotate-90"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563EB"/><stop offset="1" stop-color="#38BDF8"/></linearGradient></defs>' +
      '<circle cx="60" cy="60" r="54" fill="none" stroke="#E2E8F0" stroke-width="8"/>' +
      '<circle data-ring cx="60" cy="60" r="54" fill="none" stroke="url(#rg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + off + '"/></svg>'
    );
  }

  function checkoutPage(ev) {
    const hold = myHold(ev.id);
    if (!hold) return null;
    const { lines, totalCents } = priceLines(hold.seats);
    const remaining = hold.expiresAt - now();
    const lineHtml = lines
      .map((l) => '<div class="rounded-2xl bg-slate-50 p-4"><div class="flex items-center justify-between text-sm"><span class="font-semibold text-ink">' + l.tier.name + '</span><span class="font-semibold text-ink">' + usd(l.cents) + '</span></div>' +
        '<p class="mt-0.5 text-xs text-slate-400">' + l.seats.length + ' x ' + usd(l.tier.priceCents) + '</p>' +
        '<div class="mt-2 flex flex-wrap gap-1.5">' + l.seats.map((s) => '<span class="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-brand-600 ring-1 ring-brand-200">' + s.label + '</span>').join('') + '</div></div>')
      .join('');
    return (
      '<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6">' +
      '<a href="#/event/' + ev.id + '" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-ink">' + icon('back') + 'Back to seat map</a>' +
      '<h1 class="text-2xl font-extrabold tracking-tight">Checkout</h1><p class="mt-1 text-sm text-slate-500">' + ev.name + ' \u00b7 ' + ev.venue + '</p>' +
      '<div class="mt-6 grid gap-6 md:grid-cols-[320px_1fr]">' +
      '<div class="rounded-3xl bg-white p-6 text-center shadow-card ring-1 ring-slate-200/70"><div class="relative mx-auto h-40 w-40">' + ringSvg(remaining) +
      '<div class="absolute inset-0 flex flex-col items-center justify-center"><span class="text-3xl font-extrabold tabular-nums text-ink" data-countdown data-expires="' + hold.expiresAt + '">' + fmtClock(remaining) + '</span><span class="text-xs text-slate-400">left to pay</span></div></div>' +
      '<p class="mt-4 text-sm font-semibold text-ink">Your seats are reserved</p><p class="mt-1 text-sm text-slate-500">If time runs out they go back on sale for everyone.</p></div>' +
      '<div class="rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200/70"><h2 class="text-base font-bold">Order summary</h2><div class="mt-4 space-y-3">' + lineHtml + '</div>' +
      '<div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-5"><span class="text-sm text-slate-500">Total (USD)</span><span class="text-3xl font-extrabold text-ink">' + usd(totalCents) + '</span></div>' +
      '<label class="mt-5 flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-slate-200 px-4 py-3 text-sm"><span><span class="font-semibold text-ink">Simulate payment failure</span><span class="block text-xs text-slate-400">Demo only. Otherwise ~10% fail at random.</span></span>' +
      '<input type="checkbox" data-action="failnext" ' + (S.failNext ? 'checked' : '') + ' class="h-5 w-5 accent-blue-600" /></label>' +
      '<button data-action="pay" data-event="' + ev.id + '" ' + (ui.paying ? 'disabled' : '') + ' class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-4 py-3.5 text-base font-semibold text-white shadow-glow transition hover:opacity-95 disabled:opacity-70">' +
      (ui.paying ? '<svg class="spin h-5 w-5" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-opacity=".3" stroke-width="3"/><path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>Processing payment...' : 'Pay ' + usd(totalCents)) + '</button>' +
      '<button data-action="release" data-event="' + ev.id + '" ' + (ui.paying ? 'disabled' : '') + ' class="mt-2 w-full rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100">Release seats and go back</button>' +
      '<p class="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">' + icon('lock', 'h-3.5 w-3.5') + 'Simulated payment. No real card is charged.</p></div></div></div>'
    );
  }

  function resultPage(kind, ref) {
    const cfg = {
      confirmed: { tone: 'mint', ic: 'check', title: 'Booking confirmed', text: 'Your seats are booked. Enjoy the show!' },
      failed: { tone: 'rose', ic: 'x', title: 'Payment failed', text: 'Your card was not charged and your seats have been released. You can pick them again if they are still available.' },
      expired: { tone: 'amber', ic: 'clock', title: 'Hold expired', text: 'The 3 minute hold ran out, so your seats went back on sale. Pick seats again to continue.' },
    }[kind];
    if (!cfg) return null;
    const toneCls = { mint: 'bg-mint-50 text-mint-600 ring-mint-200', rose: 'bg-rose-50 text-rose-500 ring-rose-200', amber: 'bg-brand-50 text-brand-600 ring-brand-200' }[cfg.tone];
    let detail = '';
    let actions = '<a href="#/event/' + ref + '" class="rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-glow">Pick seats again</a><a href="#/" class="rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-ink hover:bg-slate-200">All events</a>';
    if (kind === 'confirmed') {
      const b = S.bookings.find((x) => x.id === ref);
      if (!b) return null;
      detail = bookingDetail(b);
      actions = '<a href="#/bookings" class="rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-glow">View my bookings</a><a href="#/" class="rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-ink hover:bg-slate-200">Back to events</a>';
    }
    return (
      '<div class="mx-auto max-w-lg px-4 py-14 text-center sm:px-6"><span class="pop mx-auto flex h-20 w-20 items-center justify-center rounded-full ring-8 ' + toneCls + '">' + icon(cfg.ic, 'h-9 w-9') + '</span>' +
      '<h1 class="mt-6 text-3xl font-extrabold tracking-tight">' + cfg.title + '</h1><p class="mx-auto mt-2 max-w-sm text-slate-500">' + cfg.text + '</p>' +
      (detail ? '<div class="mt-8 text-left">' + detail + '</div>' : '') +
      '<div class="mt-8 flex flex-wrap justify-center gap-3">' + actions + '</div></div>'
    );
  }

  function bookingDetail(b) {
    const ev = eventById(b.eventId);
    return (
      '<div class="rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200/70"><div class="flex items-start justify-between gap-3"><div><p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Booking</p><p class="font-mono text-sm font-bold text-ink">' + b.id + '</p></div>' +
      '<span class="rounded-full bg-mint-50 px-3 py-1 text-xs font-semibold text-mint-700 ring-1 ring-mint-200">Confirmed</span></div>' +
      '<p class="mt-3 font-bold text-ink">' + ev.name + '</p><p class="text-sm text-slate-500">' + ev.venue + ' \u00b7 ' + fmtDate(ev.startsAt) + '</p>' +
      '<div class="mt-4 space-y-2">' +
      b.lines.map((l) => '<div class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span><span class="font-semibold text-ink">' + l.tierName + '</span> <span class="text-slate-400">' + l.labels.join(', ') + '</span></span><span class="font-semibold">' + usd(l.cents) + '</span></div>').join('') +
      '</div><div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4"><span class="text-sm text-slate-500">Total paid</span><span class="text-xl font-extrabold">' + usd(b.totalCents) + '</span></div></div>'
    );
  }

  function bookingsPage() {
    const mine = S.bookings.filter((b) => b.userId === S.user).reverse();
    return (
      '<div class="mx-auto max-w-3xl px-4 py-10 sm:px-6"><h1 class="text-2xl font-extrabold tracking-tight">My bookings</h1><p class="mt-1 text-sm text-slate-500">Showing bookings for ' + userName(S.user) + '.</p>' +
      (mine.length
        ? '<div class="mt-6 space-y-4">' + mine.map(bookingDetail).join('') + '</div>'
        : '<div class="mt-6 rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center"><span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">' + icon('ticket', 'h-6 w-6') + '</span><p class="mt-4 font-semibold text-ink">No bookings yet</p><p class="mt-1 text-sm text-slate-400">Pick an event and grab your seats.</p><a href="#/" class="mt-5 inline-block rounded-xl bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-glow">Browse events</a></div>')
      + '</div>'
    );
  }

  /* ---------- routing / rendering ---------- */
  function currentRoute() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    const [a, b, c] = parts;
    if (!a) return { name: 'home' };
    if (a === 'event' && eventById(b)) return { name: 'event', ev: eventById(b) };
    if (a === 'checkout' && eventById(b)) return { name: 'checkout', ev: eventById(b) };
    if (a === 'result') return { name: 'result', kind: b, ref: c };
    if (a === 'bookings') return { name: 'bookings' };
    return { name: 'home' };
  }

  function render() {
    const r = currentRoute();
    let page;
    if (r.name === 'event') page = eventPage(r.ev);
    else if (r.name === 'checkout') {
      page = checkoutPage(r.ev);
      if (!page) {
        location.hash = '#/event/' + r.ev.id;
        return;
      }
    } else if (r.name === 'result') {
      page = resultPage(r.kind, r.ref);
      if (!page) {
        location.hash = '#/';
        return;
      }
    } else if (r.name === 'bookings') page = bookingsPage();
    else page = homePage();
    document.getElementById('app').innerHTML = header() + '<main>' + page + '</main><div id="toasts" class="fixed right-4 top-20 z-50 flex w-[min(92vw,360px)] flex-col gap-3"></div>' + tools();
    renderToasts();
  }

  /* ---------- actions ---------- */
  function doHold(eventId) {
    const sel = selection(eventId);
    const wanted = [...sel].map((id) => S.seats[id]);
    // Mirrors the server's atomic conditional UPDATE: all-or-nothing, expired holds count as free.
    const lost = wanted.filter((s) => seatState(s) !== 'available');
    if (lost.length) {
      lost.forEach((s) => sel.delete(s.id));
      toast('error', lost.length + ' seat' + (lost.length > 1 ? 's were' : ' was') + ' just taken', lost.map((s) => s.label).join(', ') + ' is no longer available. Your hold was not created.', 6000);
      render();
      return;
    }
    const expiresAt = now() + HOLD_MS;
    wanted.forEach((s) => {
      S.seats[s.id].status = 'HELD';
      S.seats[s.id].heldBy = S.user;
      S.seats[s.id].holdExpiresAt = expiresAt;
    });
    sel.clear();
    save();
    location.hash = '#/checkout/' + eventId;
  }

  function doPay(eventId) {
    const hold = myHold(eventId);
    if (!hold || ui.paying) return;
    ui.paying = true;
    render();
    setTimeout(() => {
      ui.paying = false;
      const h = myHold(eventId);
      if (!h) {
        location.hash = '#/result/expired/' + eventId;
        return;
      }
      const failed = S.failNext || Math.random() < 0.1;
      S.failNext = false;
      if (failed) {
        releaseSeats(h.seats);
        save();
        location.hash = '#/result/failed/' + eventId;
        return;
      }
      const { lines, totalCents } = priceLines(h.seats);
      h.seats.forEach((s) => (S.seats[s.id].status = 'BOOKED'));
      h.seats.forEach((s) => {
        S.seats[s.id].heldBy = S.user;
        S.seats[s.id].holdExpiresAt = null;
      });
      const booking = {
        id: 'BK-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
        userId: S.user,
        eventId,
        totalCents,
        createdAt: now(),
        lines: lines.map((l) => ({ tierName: l.tier.name, labels: l.seats.map((s) => s.label), cents: l.cents })),
      };
      S.bookings.push(booking);
      save();
      location.hash = '#/result/confirmed/' + booking.id;
    }, 1100);
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action]');
    if (!t || t.type === 'checkbox') return;
    const a = t.dataset.action;
    if (a === 'user') {
      S.user = t.dataset.id;
      ui.sheet = false;
      save();
      render();
    } else if (a === 'seat') {
      const seat = S.seats[t.dataset.seat];
      if (myHold(seat.eventId)) return toast('info', 'You already have seats on hold', 'Pay for them or release them before choosing more.');
      const sel = selection(seat.eventId);
      sel.has(seat.id) ? sel.delete(seat.id) : sel.add(seat.id);
      render();
    } else if (a === 'section') {
      const r = currentRoute();
      ui.section[r.ev.id] = t.dataset.section || null;
      render();
    } else if (a === 'hold') doHold(t.dataset.event);
    else if (a === 'pay') doPay(t.dataset.event);
    else if (a === 'clear') {
      selection(t.dataset.event).clear();
      ui.sheet = false;
      render();
    } else if (a === 'release') {
      const h = myHold(t.dataset.event);
      if (h) releaseSeats(h.seats);
      save();
      ui.sheet = false;
      toast('info', 'Seats released', 'They are available to everyone again.');
      location.hash = '#/event/' + t.dataset.event;
      render();
    } else if (a === 'sheet') {
      ui.sheet = !ui.sheet;
      render();
    } else if (a === 'tools') {
      ui.tools = !ui.tools;
      render();
    } else if (a === 'ff') {
      S.offset += 60000;
      save();
      tick();
      toast('info', 'Clock moved forward 60s');
    } else if (a === 'demand') {
      const r = currentRoute();
      if (!r.ev) return toast('info', 'Open an event first', 'Demand is simulated for the event you are viewing.');
      setDemand(r.ev, t.dataset.kind);
      save();
      toast('info', 'Demand set: ' + t.dataset.kind);
      render();
    } else if (a === 'rival') {
      const r = currentRoute();
      const sel = r.ev ? selection(r.ev.id) : new Set();
      const id = [...sel][0];
      if (!id) return toast('info', 'Select a seat first', 'Pick an available seat on an event page, then click this again.');
      const rival = S.user === 'bob' ? 'alice' : 'bob';
      S.seats[id].status = 'HELD';
      S.seats[id].heldBy = rival;
      S.seats[id].holdExpiresAt = now() + HOLD_MS;
      sel.delete(id);
      save();
      toast('error', S.seats[id].label + ' was just taken', userName(rival) + ' reserved it a moment ago. Pick another seat.', 6000);
      render();
    } else if (a === 'reset') {
      S = initState();
      ui.selection = {};
      ui.sheet = false;
      save();
      toast('success', 'Demo data reset');
      location.hash = '#/';
      render();
    }
  });
  document.addEventListener('keydown', (e) => {
    const g = e.target.closest && e.target.closest('g[data-action]');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.dataset && e.target.dataset.action === 'failnext') {
      S.failNext = e.target.checked;
      save();
    }
  });

  /* ---------- clock: countdowns and expiry (no full re-render unless something expired) ---------- */
  function tick() {
    const r = currentRoute();
    let expired = false;
    document.querySelectorAll('[data-countdown]').forEach((el) => {
      const exp = Number(el.dataset.expires);
      const left = exp - now();
      if (left <= 0) expired = true;
      el.textContent = fmtClock(left);
    });
    const ring = document.querySelector('[data-ring]');
    if (ring) {
      const exp = Number(document.querySelector('[data-countdown]').dataset.expires);
      const left = Math.max(0, exp - now());
      const C = 2 * Math.PI * 54;
      ring.setAttribute('stroke-dashoffset', C * (1 - left / HOLD_MS));
      ring.setAttribute('stroke', left < 30000 ? '#F43F5E' : 'url(#rg)');
    }
    if (expired) {
      // Lazy expiry: the seats are simply treated as available again; clean the rows for tidiness.
      Object.values(S.seats).forEach((s) => {
        if (s.status === 'HELD' && s.holdExpiresAt <= now()) {
          if (s.heldBy === S.user) toast('info', 'Hold expired', 'Your seats went back on sale.');
          s.status = 'AVAILABLE';
          s.heldBy = null;
          s.holdExpiresAt = null;
        }
      });
      save();
      if (r.name === 'checkout') location.hash = '#/result/expired/' + r.ev.id;
      else render();
    }
  }
  setInterval(tick, 1000);

  window.addEventListener('hashchange', () => {
    ui.sheet = false;
    render();
    window.scrollTo(0, 0);
  });
  render();
})();
