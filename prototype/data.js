/**
 * Prototype mock data. Mirrors backend/prisma/seed.ts:
 * same events, tiers, prices (integer cents, USD) and seat counts, and the same rule that
 * only the first FREE_SEATS_PER_TIER seats of every tier are AVAILABLE (the rest BOOKED).
 *
 * The 4th event ("Jazz Under the Stars") exists only in the prototype so the sold-out
 * card state can be reviewed. It is NOT in the backend seed.
 */
(function () {
  const FREE_SEATS_PER_TIER = 3;
  const DAY = 24 * 60 * 60 * 1000;

  function startsAt(daysFromNow) {
    const d = new Date(Date.now() + daysFromNow * DAY);
    d.setHours(19, 30, 0, 0);
    return d.getTime();
  }

  const EVENTS = [
    {
      id: 'rock',
      name: 'Summer Rock Festival',
      venue: 'Madison Square Garden, New York',
      startsAt: startsAt(30),
      icon: 'music',
      focal: 'Stage',
      gradient: 'linear-gradient(135deg,#2563EB 0%,#38BDF8 100%)',
      tiers: [
        { id: 'rock-vip', name: 'VIP', code: 'VIP', priceCents: 10000, seats: 20 },
        { id: 'rock-fr', name: 'Front Row', code: 'FR', priceCents: 5000, seats: 40 },
        { id: 'rock-ga', name: 'General Admission', code: 'GA', priceCents: 1000, seats: 100 },
      ],
    },
    {
      id: 'cup',
      name: 'Champions Cup Final',
      venue: 'Wembley Stadium, London',
      startsAt: startsAt(45),
      icon: 'trophy',
      focal: 'Pitch',
      layout: 'stadium', // oval pitch with rings of stands (angles: 0 = east, 90 = south, 270 = north)
      gradient: 'linear-gradient(135deg,#1D4ED8 0%,#60A5FA 100%)',
      tiers: [
        {
          id: 'cup-box', name: 'Executive Box', code: 'BOX', priceCents: 25000, tint: '#93C5FD', compact: true,
          ring: [150, 190],
          sections: [
            { code: 'BN', name: 'Executive Box North', rows: 2, perRow: 3, angle: [245, 295] },
            { code: 'BS', name: 'Executive Box South', rows: 2, perRow: 3, angle: [65, 115] },
          ],
        },
        {
          id: 'cup-lb', name: 'Lower Bowl', code: 'LB', priceCents: 9000, tint: '#BAE0FD',
          ring: [204, 262],
          sections: [
            { code: 'LN', name: 'Lower Bowl North', rows: 3, perRow: 6, angle: [235, 305] },
            { code: 'LE', name: 'Lower Bowl East', rows: 3, perRow: 4, angle: [-55, 55] },
            { code: 'LS', name: 'Lower Bowl South', rows: 3, perRow: 6, angle: [55, 125] },
            { code: 'LW', name: 'Lower Bowl West', rows: 3, perRow: 4, angle: [125, 235] },
          ],
        },
        {
          id: 'cup-ub', name: 'Upper Bowl', code: 'UB', priceCents: 4500, tint: '#DBEEFE',
          ring: [276, 334],
          sections: [
            { code: 'UN', name: 'Upper Bowl North', rows: 4, perRow: 6, angle: [235, 305] },
            { code: 'UE', name: 'Upper Bowl East', rows: 4, perRow: 4, angle: [-55, 55] },
            { code: 'US', name: 'Upper Bowl South', rows: 4, perRow: 6, angle: [55, 125] },
            { code: 'UW', name: 'Upper Bowl West', rows: 4, perRow: 4, angle: [125, 235] },
          ],
        },
        {
          id: 'cup-fs', name: 'Family Stand', code: 'FS', priceCents: 2500, tint: '#EFF8FF',
          ring: [348, 388],
          sections: [
            { code: 'FE', name: 'Family Stand East', rows: 4, perRow: 5, angle: [-40, 40] },
            { code: 'FW', name: 'Family Stand West', rows: 4, perRow: 5, angle: [140, 220] },
          ],
        },
      ],
    },
    {
      id: 'indie',
      name: 'Indie Night Live',
      venue: 'Sydney Opera House, Sydney',
      startsAt: startsAt(60),
      icon: 'mic',
      focal: 'Stage',
      layout: 'auditorium', // venue layout type, chosen when the event is created
      gradient: 'linear-gradient(135deg,#0EA5E9 0%,#3B82F6 100%)',
      tiers: [
        {
          id: 'indie-orc', name: 'Orchestra', code: 'ORC', priceCents: 9000, tint: '#BAE0FD',
          ring: [150, 290], // inner/outer radius of this tier band on the venue map
          sections: [
            { code: 'OL', name: 'Orchestra Left', rows: 6, perRow: 5, angle: [110, 145] },
            { code: 'OC', name: 'Orchestra Center', rows: 6, perRow: 8, angle: [70, 110] },
            { code: 'OR', name: 'Orchestra Right', rows: 6, perRow: 5, angle: [35, 70] },
          ],
        },
        {
          id: 'indie-mez', name: 'Mezzanine', code: 'MEZ', priceCents: 6000, tint: '#DBEEFE',
          ring: [305, 385],
          sections: [
            { code: 'ML', name: 'Mezzanine Left', rows: 4, perRow: 4, angle: [110, 145] },
            { code: 'MC', name: 'Mezzanine Center', rows: 4, perRow: 8, angle: [70, 110] },
            { code: 'MR', name: 'Mezzanine Right', rows: 4, perRow: 4, angle: [35, 70] },
          ],
        },
        {
          id: 'indie-bal', name: 'Balcony', code: 'BAL', priceCents: 3500, tint: '#EFF8FF',
          ring: [400, 470],
          sections: [
            { code: 'BL', name: 'Balcony Left', rows: 3, perRow: 5, angle: [110, 145] },
            { code: 'BC', name: 'Balcony Center', rows: 3, perRow: 10, angle: [70, 110] },
            { code: 'BR', name: 'Balcony Right', rows: 3, perRow: 5, angle: [35, 70] },
          ],
        },
      ],
    },
    {
      id: 'jazz',
      name: 'Jazz Under the Stars',
      venue: 'Hollywood Bowl, Los Angeles',
      startsAt: startsAt(20),
      icon: 'music',
      focal: 'Stage',
      gradient: 'linear-gradient(135deg,#475569 0%,#94A3B8 100%)',
      soldOut: true, // prototype-only: every seat is BOOKED
      tiers: [
        { id: 'jazz-pre', name: 'Premium', code: 'PRE', priceCents: 12000, seats: 16 },
        { id: 'jazz-std', name: 'Standard', code: 'STD', priceCents: 6000, seats: 40 },
      ],
    },
  ];

  function seatLabel(code, i) {
    return code + '-' + String(i + 1).padStart(2, '0');
  }

  const rowLabel = (i) => String.fromCharCode(65 + i);

  // Seat ids are deterministic, so tiers always know theirs (even when seat state is restored from localStorage).
  // Flat tiers: "<tier>:<n>". Sectioned tiers (auditorium): "<tier>:<section>:<row><n>" with a row/seat grid per section.
  EVENTS.forEach((ev) =>
    ev.tiers.forEach((tier) => {
      if (tier.sections) {
        tier.seatIds = [];
        tier.sections.forEach((sec) => {
          sec.id = tier.id + ':' + sec.code;
          sec.tierId = tier.id;
          sec.grid = Array.from({ length: sec.rows }, (_, r) =>
            Array.from({ length: sec.perRow }, (_, n) => sec.id + ':' + rowLabel(r) + (n + 1))
          );
          sec.seatIds = sec.grid.flat();
          tier.seatIds.push(...sec.seatIds);
        });
        tier.seats = tier.seatIds.length;
      } else {
        tier.seatIds = Array.from({ length: tier.seats }, (_, i) => tier.id + ':' + (i + 1));
      }
    })
  );

  /** For sectioned tiers the 3 free seats are spread across sections (one per section) so the map shows availability in several places. */
  function freeSeatIds(tier) {
    if (!tier.sections) return new Set(tier.seatIds.slice(0, FREE_SEATS_PER_TIER));
    const free = new Set();
    for (let j = 0; j < FREE_SEATS_PER_TIER; j++) {
      const sec = tier.sections[j % tier.sections.length];
      const r = Math.min(1 + Math.floor(j / tier.sections.length), sec.rows - 1);
      let c = Math.floor(sec.perRow / 2);
      while (free.has(sec.grid[r][c % sec.perRow])) c++; // avoid picking the same seat twice
      free.add(sec.grid[r][c % sec.perRow]);
    }
    return free;
  }

  /** Builds the dynamic seat table: { [seatId]: {id,eventId,tierId,sectionId?,label,rowLabel?,n,status,heldBy,holdExpiresAt} } */
  function buildSeats() {
    const seats = {};
    EVENTS.forEach((ev) => {
      ev.tiers.forEach((tier) => {
        const free = freeSeatIds(tier);
        const make = (id, extra) => {
          seats[id] = Object.assign(
            { id, eventId: ev.id, tierId: tier.id, status: !ev.soldOut && free.has(id) ? 'AVAILABLE' : 'BOOKED', heldBy: null, holdExpiresAt: null },
            extra
          );
        };
        if (tier.sections) {
          tier.sections.forEach((sec) =>
            sec.grid.forEach((row, r) =>
              row.forEach((id, i) => make(id, { sectionId: sec.id, label: sec.code + '-' + rowLabel(r) + (i + 1), rowLabel: rowLabel(r), n: i + 1 }))
            )
          );
        } else {
          tier.seatIds.forEach((id, i) => make(id, { label: seatLabel(tier.code, i), n: i + 1 }));
        }
      });
    });
    return seats;
  }

  window.PROTO = { EVENTS, buildSeats, rowLabel, HOLD_MS: 3 * 60 * 1000 };
})();
