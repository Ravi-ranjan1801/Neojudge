import React, { useMemo, useState } from 'react';

const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY_LABELS   = ['S','M','T','W','T','F','S'];

function getColorClass(count) {
  if (!count)    return 'bg-surface-700';
  if (count <= 2) return 'bg-brand-900';
  if (count <= 5) return 'bg-brand-700';
  if (count <= 9) return 'bg-brand-600';
  return 'bg-brand-400';
}

export default function HeatmapCalendar({ data = [] }) {
  const [tooltip, setTooltip] = useState(null);

  const { grid, monthMarks, totalSubs, activeDays } = useMemo(() => {
    const map = {};
    let totalSubs = 0;
    data.forEach(d => { map[d._id] = d; totalSubs += d.count; });

    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 363);
    start.setDate(start.getDate() - start.getDay()); // align to Sunday

    const grid = [];
    const monthMarks = [];
    let prevMonth = -1;

    for (let w = 0; w < 53; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const dt  = new Date(start.getTime() + (w * 7 + d) * 86400000);
        const key = dt.toISOString().slice(0, 10);
        const m   = dt.getMonth();
        if (m !== prevMonth && dt <= today) {
          monthMarks.push({ label: MONTH_LABELS[m], col: w });
          prevMonth = m;
        }
        const info = map[key];
        week.push({ key, count: info?.count || 0, accepted: info?.accepted || 0, future: dt > today });
      }
      grid.push(week);
    }

    const activeDays = Object.keys(map).length;
    return { grid, monthMarks, totalSubs, activeDays };
  }, [data]);

  return (
    <div>
      {/* Month row */}
      <div className="relative ml-7 h-5 mb-0.5">
        {monthMarks.map((m, i) => (
          <span key={i} className="absolute text-[10px] text-gray-500"
                style={{ left: `${m.col * 13}px` }}>
            {m.label}
          </span>
        ))}
      </div>

      <div className="flex gap-0.5 overflow-x-auto no-scrollbar">
        {/* Day labels col */}
        <div className="flex flex-col gap-0.5 mr-1">
          {DAY_LABELS.map((d, i) => (
            <div key={i} className="h-[11px] text-[9px] text-gray-600 leading-[11px] w-5 text-right pr-1">
              {i % 2 === 1 ? d : ''}
            </div>
          ))}
        </div>
        {/* Cells */}
        {grid.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-0.5">
            {week.map((cell, di) => (
              <div
                key={di}
                onMouseEnter={e => {
                  if (!cell.future) {
                    const r = e.currentTarget.getBoundingClientRect();
                    setTooltip({ ...cell, x: r.left, y: r.top });
                  }
                }}
                onMouseLeave={() => setTooltip(null)}
                className={`w-[11px] h-[11px] rounded-[2px] cursor-default transition-all
                  ${cell.future ? 'opacity-0' : getColorClass(cell.count)}
                  ${!cell.future && cell.count > 0 ? 'hover:ring-1 hover:ring-brand-400/50' : ''}`}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between mt-3">
        <div className="text-xs text-gray-500">
          {totalSubs} submissions · {activeDays} active days in the past year
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-gray-600">Less</span>
          {['bg-surface-700','bg-brand-900','bg-brand-700','bg-brand-600','bg-brand-400'].map((c,i)=>(
            <div key={i} className={`w-[11px] h-[11px] rounded-[2px] ${c}`} />
          ))}
          <span className="text-[10px] text-gray-600">More</span>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div className="fixed z-50 pointer-events-none bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-xs shadow-xl"
             style={{ left: tooltip.x - 70, top: tooltip.y - 54 }}>
          <div className="font-medium text-gray-100 mb-0.5">{tooltip.key}</div>
          <div className="text-gray-400">{tooltip.count} submissions · {tooltip.accepted} accepted</div>
        </div>
      )}
    </div>
  );
}
