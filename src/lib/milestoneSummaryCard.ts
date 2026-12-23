import {
  DailyGoalMetrics,
  RitualJournalEntry,
  RitualProgressRecord,
  DEFAULT_DAILY_RITUALS,
  hasRitualRecordContent,
  getTodayDateKey,
} from './dailyRituals';
import { getAllLocalRitualRecords } from './offlineProfileSync';

export type MilestoneCardAspect = 'portrait' | 'landscape';
export type MilestoneCardTheme = 'light' | 'dark';

export interface MilestoneJournalHighlight {
  dateKey: string;
  ritualTitle: string;
  reflection: string;
  mood?: string;
  ghatName?: string;
  photoDataUrl?: string;
}

export interface MilestoneSummaryData {
  pilgrimName: string;
  homeCity: string;
  eventLabel: string;
  sankalpaLabel: string;
  ghatName: string;
  generatedDate: string;
  activeDaysCount: number;
  totalRitualsCompleted: number;
  todayCompletedCount: number;
  todayTotalCount: number;
  todayPercentage: number;
  streakDays: number;
  totalJournals: number;
  photosCount: number;
  audiosCount: number;
  totalCircumambulations: number;
  totalMeditationMinutes: number;
  dailyGoalSummary: {
    label: string;
    current: number;
    target: number;
    unitShort: string;
    percentage: number;
  };
  highlights: MilestoneJournalHighlight[];
  latestPhotoDataUrl?: string;
}

export function buildMilestoneSummaryData(params: {
  pilgrimName: string;
  homeCity: string;
  eventLabel: string;
  sankalpaLabel: string;
  ghatName: string;
  currentRecord: RitualProgressRecord;
  todayCompletedCount: number;
  todayTotalCount: number;
  todayPercentage: number;
  dailyGoalMetrics: DailyGoalMetrics;
}): MilestoneSummaryData {
  const stored = getAllLocalRitualRecords();
  if (
    params.currentRecord?.dateKey &&
    (params.currentRecord.dateKey === getTodayDateKey() ||
      Boolean(stored[params.currentRecord.dateKey]) ||
      hasRitualRecordContent(params.currentRecord))
  ) {
    stored[params.currentRecord.dateKey] = params.currentRecord;
  }

  let activeDaysCount = 0;
  let totalRitualsCompleted = 0;
  let maxStreak = params.currentRecord?.streakDays || 0;
  let photosCount = 0;
  let audiosCount = 0;
  let totalCircumambulations = 0;
  let totalMeditationMinutes = 0;
  let latestPhotoDataUrl: string | undefined;

  const ritualTitleMap = new Map<string, string>();
  DEFAULT_DAILY_RITUALS.forEach((r) => ritualTitleMap.set(r.id, r.title.en));

  const allHighlights: { sortKey: string; item: MilestoneJournalHighlight }[] = [];

  Object.entries(stored)
    .sort(([a], [b]) => b.localeCompare(a))
    .forEach(([dateKey, rec]) => {
      if (!rec) return;
      (rec.customRituals || []).forEach((r) => ritualTitleMap.set(r.id, r.title.en));

      let dayCompleted = 0;
      if (rec.completedBySankalpa && Object.keys(rec.completedBySankalpa).length > 0) {
        Object.values(rec.completedBySankalpa).forEach((m) => {
          dayCompleted += Object.keys(m || {}).length;
        });
      } else if (rec.completedIds) {
        dayCompleted += Object.keys(rec.completedIds).length;
      }
      totalRitualsCompleted += dayCompleted;
      if ((rec.streakDays || 0) > maxStreak) maxStreak = rec.streakDays;

      const circ = rec.dailyGoalProgress?.circumambulationsDone || 0;
      const med = rec.dailyGoalProgress?.meditationMinutesDone || 0;
      totalCircumambulations += circ;
      totalMeditationMinutes += med;

      const dayJournals = Object.values(rec.journals || {});
      const memCount = Object.keys(rec.memories || {}).length;
      photosCount += memCount;

      if (!latestPhotoDataUrl && rec.memories) {
        const firstMem = Object.values(rec.memories).find((m) => Boolean(m?.dataUrl));
        if (firstMem?.dataUrl) latestPhotoDataUrl = firstMem.dataUrl;
      }

      if (dayCompleted > 0 || dayJournals.length > 0 || circ > 0 || med > 0) {
        activeDaysCount += 1;
      }

      dayJournals.forEach((entry: RitualJournalEntry) => {
        if (!entry) return;
        if (entry.photo?.dataUrl) {
          photosCount += 1;
          if (!latestPhotoDataUrl) latestPhotoDataUrl = entry.photo.dataUrl;
        }
        if (entry.audio?.dataUrl) {
          audiosCount += 1;
        }
        const trimmed = (entry.reflection || '').trim();
        if (trimmed || entry.photo?.dataUrl) {
          allHighlights.push({
            sortKey: `${dateKey} ${entry.updatedAt || ''}`,
            item: {
              dateKey,
              ritualTitle: ritualTitleMap.get(entry.ritualId) || 'Sacred Pilgrimage Ritual',
              reflection:
                trimmed ||
                entry.photo?.caption ||
                (entry.audio ? 'Recorded voice reflection' : 'Completed sacred ritual'),
              mood: entry.mood,
              ghatName: entry.ghatName || params.ghatName,
              photoDataUrl: entry.photo?.dataUrl,
            },
          });
        }
      });
    });

  allHighlights.sort((a, b) => b.sortKey.localeCompare(a.sortKey));

  return {
    pilgrimName: params.pilgrimName,
    homeCity: params.homeCity,
    eventLabel: params.eventLabel,
    sankalpaLabel: params.sankalpaLabel,
    ghatName: params.ghatName,
    generatedDate: getTodayDateKey(),
    activeDaysCount: Math.max(activeDaysCount, 1),
    totalRitualsCompleted,
    todayCompletedCount: params.todayCompletedCount,
    todayTotalCount: params.todayTotalCount,
    todayPercentage: params.todayPercentage,
    streakDays: Math.max(maxStreak, 1),
    totalJournals: allHighlights.length,
    photosCount,
    audiosCount,
    totalCircumambulations,
    totalMeditationMinutes,
    dailyGoalSummary: {
      label: params.dailyGoalMetrics.unitLabel,
      current: params.dailyGoalMetrics.current,
      target: params.dailyGoalMetrics.target,
      unitShort: params.dailyGoalMetrics.unitShort,
      percentage: params.dailyGoalMetrics.percentage,
    },
    highlights: allHighlights.slice(0, 2).map((h) => h.item),
    latestPhotoDataUrl,
  };
}

export function buildMilestoneShareCaption(summary: MilestoneSummaryData): string {
  const topHighlight = summary.highlights[0];
  const lines = [
    `${summary.pilgrimName} — Pilgrimage Milestone Summary (${summary.eventLabel})`,
    `Active Days: ${summary.activeDaysCount} | Completed Rituals: ${summary.totalRitualsCompleted} | Streak: ${summary.streakDays} days`,
    `Daily Goal (${summary.dailyGoalSummary.label}): ${summary.dailyGoalSummary.current}/${summary.dailyGoalSummary.target} ${summary.dailyGoalSummary.unitShort} (${summary.dailyGoalSummary.percentage}%)`,
    `Journal Reflections: ${summary.totalJournals} (${summary.photosCount} photos, ${summary.audiosCount} audio notes)`,
  ];
  if (topHighlight) {
    const excerpt =
      topHighlight.reflection.length > 120
        ? `${topHighlight.reflection.slice(0, 117)}...`
        : topHighlight.reflection;
    lines.push(
      `Highlight (${topHighlight.ritualTitle}${topHighlight.mood ? ` · ${topHighlight.mood}` : ''}): "${excerpt}"`
    );
  }
  lines.push(`Ghat: ${summary.ghatName} #Pushkaralu #SacredJourney #DailySadhana`);
  return lines.join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = (text || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        // Consume remainder into final line and truncate if needed
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let finalLine = rest;
        while (ctx.measureText(`${finalLine}...`).width > maxWidth && finalLine.length > 4) {
          finalLine = finalLine.slice(0, -1).trim();
        }
        lines.push(finalLine.length < rest.length ? `${finalLine}...` : finalLine);
        return lines;
      }
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderMilestoneSummaryPng(
  summary: MilestoneSummaryData,
  options: {
    aspect: MilestoneCardAspect;
    theme: MilestoneCardTheme;
    includeCity: boolean;
    includePhoto: boolean;
  }
): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  const isPortrait = options.aspect === 'portrait';
  const W = isPortrait ? 1080 : 1280;
  const H = isPortrait ? 1350 : 760;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize canvas context.');
  }

  const isDark = options.theme === 'dark';
  const palette = isDark
    ? {
        bg: '#0f172a',
        surface: '#1e293b',
        surfaceAlt: '#0b1220',
        border: '#334155',
        accent: '#ea580c',
        accentSoft: '#fb923c',
        emerald: '#10b981',
        blue: '#38bdf8',
        text: '#f8fafc',
        muted: '#94a3b8',
      }
    : {
        bg: '#faf8f5',
        surface: '#ffffff',
        surfaceAlt: '#f8fafc',
        border: '#e2e8f0',
        accent: '#c2410c',
        accentSoft: '#ea580c',
        emerald: '#047857',
        blue: '#1d4ed8',
        text: '#0f172a',
        muted: '#475569',
      };

  // Base Canvas Fill (Solid architectural background, zero gradients)
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Outer Saffron Top & Bottom Accent Bars
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 10, W, 10);

  const pad = isPortrait ? 56 : 48;
  const innerW = W - pad * 2;
  const fontSans = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  // Header Section
  let cursorY = pad + 8;

  ctx.fillStyle = palette.accent;
  ctx.font = `700 18px ${fontMono}`;
  ctx.textBaseline = 'top';
  ctx.fillText(summary.eventLabel.toUpperCase(), pad, cursorY);

  ctx.fillStyle = palette.muted;
  ctx.font = `600 17px ${fontMono}`;
  const dateText = `RECORDED · ${summary.generatedDate}`;
  const dateW = ctx.measureText(dateText).width;
  ctx.fillText(dateText, W - pad - dateW, cursorY);

  cursorY += 34;

  // Pilgrim Title & Subtitle
  ctx.fillStyle = palette.text;
  ctx.font = `800 ${isPortrait ? 44 : 36}px ${fontSans}`;
  ctx.fillText(`${summary.pilgrimName}'s Milestone Summary`, pad, cursorY);
  cursorY += isPortrait ? 56 : 46;

  ctx.fillStyle = palette.muted;
  ctx.font = `500 ${isPortrait ? 22 : 19}px ${fontSans}`;
  const subParts = [
    options.includeCity && summary.homeCity ? summary.homeCity : null,
    `Primary Ghat: ${summary.ghatName}`,
    `Active Sankalpa`,
  ].filter(Boolean);
  ctx.fillText(subParts.join('  ·  '), pad, cursorY);
  cursorY += isPortrait ? 44 : 36;

  // Horizontal Hairline
  ctx.fillStyle = palette.border;
  ctx.fillRect(pad, cursorY, innerW, 2);
  cursorY += isPortrait ? 30 : 22;

  // Optional Photo + KPI Grid
  const photoImg =
    options.includePhoto && summary.latestPhotoDataUrl
      ? await loadImageElement(summary.latestPhotoDataUrl)
      : null;

  // 4-Column KPI Row
  const kpiCols = 4;
  const kpiGap = 16;
  const kpiW = (innerW - kpiGap * (kpiCols - 1)) / kpiCols;
  const kpiH = isPortrait ? 132 : 108;

  const kpis = [
    {
      label: 'ACTIVE DAYS',
      value: `${summary.activeDaysCount}`,
      sub: `${summary.streakDays}d streak`,
      color: palette.accent,
    },
    {
      label: 'RITUALS DONE',
      value: `${summary.totalRitualsCompleted}`,
      sub: `${summary.todayPercentage}% today`,
      color: palette.emerald,
    },
    {
      label: 'JOURNAL NOTES',
      value: `${summary.totalJournals}`,
      sub: `${summary.photosCount} photos · ${summary.audiosCount} audio`,
      color: palette.blue,
    },
    {
      label: 'SADHANA LOGGED',
      value:
        summary.dailyGoalSummary.unitShort === 'rounds'
          ? `${summary.totalCircumambulations}`
          : `${summary.totalMeditationMinutes}m`,
      sub:
        summary.dailyGoalSummary.unitShort === 'rounds'
          ? `Parikrama (${summary.totalMeditationMinutes}m Dhyana)`
          : `Dhyana (${summary.totalCircumambulations} Parikrama)`,
      color: palette.accentSoft,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const kx = pad + idx * (kpiW + kpiGap);
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, kx, cursorY, kpiW, kpiH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.muted;
    ctx.font = `700 13px ${fontMono}`;
    ctx.fillText(kpi.label, kx + 18, cursorY + 18);

    ctx.fillStyle = kpi.color;
    ctx.font = `800 ${isPortrait ? 40 : 32}px ${fontMono}`;
    ctx.fillText(kpi.value, kx + 18, cursorY + (isPortrait ? 44 : 38));

    ctx.fillStyle = palette.muted;
    ctx.font = `500 13px ${fontSans}`;
    ctx.fillText(kpi.sub, kx + 18, cursorY + kpiH - 28);
  });

  cursorY += kpiH + (isPortrait ? 28 : 20);

  // Daily Goal & Today's Ritual Progress Strip
  const progH = isPortrait ? 134 : 104;
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, pad, cursorY, innerW, progH, 16);
  ctx.fill();
  ctx.stroke();

  const halfBarW = (innerW - 72) / 2;
  const bar1X = pad + 24;
  const bar2X = pad + 48 + halfBarW;
  const barTitleY = cursorY + 20;

  // Left Bar: Today's Ritual Checklist
  ctx.fillStyle = palette.text;
  ctx.font = `700 17px ${fontSans}`;
  ctx.fillText("Today's Ritual Completion", bar1X, barTitleY);
  ctx.fillStyle = palette.emerald;
  ctx.font = `700 17px ${fontMono}`;
  const rPctTxt = `${summary.todayCompletedCount}/${summary.todayTotalCount} (${summary.todayPercentage}%)`;
  ctx.fillText(rPctTxt, bar1X + halfBarW - ctx.measureText(rPctTxt).width, barTitleY);

  ctx.fillStyle = isDark ? '#334155' : '#e2e8f0';
  drawRoundedRect(ctx, bar1X, barTitleY + 34, halfBarW, 14, 7);
  ctx.fill();
  if (summary.todayPercentage > 0) {
    ctx.fillStyle = palette.emerald;
    drawRoundedRect(
      ctx,
      bar1X,
      barTitleY + 34,
      Math.max(14, (halfBarW * summary.todayPercentage) / 100),
      14,
      7
    );
    ctx.fill();
  }

  // Right Bar: Active Daily Sadhana Goal
  ctx.fillStyle = palette.text;
  ctx.font = `700 17px ${fontSans}`;
  ctx.fillText(`Daily Goal: ${summary.dailyGoalSummary.label}`, bar2X, barTitleY);
  ctx.fillStyle = palette.accent;
  ctx.font = `700 17px ${fontMono}`;
  const gPctTxt = `${summary.dailyGoalSummary.current}/${summary.dailyGoalSummary.target} ${summary.dailyGoalSummary.unitShort} (${summary.dailyGoalSummary.percentage}%)`;
  ctx.fillText(gPctTxt, bar2X + halfBarW - ctx.measureText(gPctTxt).width, barTitleY);

  ctx.fillStyle = isDark ? '#334155' : '#e2e8f0';
  drawRoundedRect(ctx, bar2X, barTitleY + 34, halfBarW, 14, 7);
  ctx.fill();
  if (summary.dailyGoalSummary.percentage > 0) {
    ctx.fillStyle =
      summary.dailyGoalSummary.percentage >= 100 ? palette.emerald : palette.accentSoft;
    drawRoundedRect(
      ctx,
      bar2X,
      barTitleY + 34,
      Math.max(14, (halfBarW * summary.dailyGoalSummary.percentage) / 100),
      14,
      7
    );
    ctx.fill();
  }

  if (isPortrait) {
    ctx.fillStyle = palette.muted;
    ctx.font = `500 14px ${fontSans}`;
    ctx.fillText(
      `Sankalpa Focus: ${summary.sankalpaLabel}`,
      bar1X,
      barTitleY + 68
    );
  }

  cursorY += progH + (isPortrait ? 30 : 20);

  // Journal Highlights Section
  const footerReserve = 66;
  const remainingH = H - cursorY - footerReserve;

  ctx.fillStyle = palette.text;
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText('Ritual Journal Highlights', pad, cursorY);
  cursorY += 34;

  const contentAreaH = Math.max(120, remainingH - 42);
  const photoBoxW = photoImg ? (isPortrait ? 310 : 280) : 0;
  const highlightsW = photoImg ? innerW - photoBoxW - 22 : innerW;

  if (photoImg && photoBoxW > 0) {
    const px = pad + highlightsW + 22;
    const py = cursorY;
    const ph = Math.min(contentAreaH, isPortrait ? 390 : 250);
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, px, py, photoBoxW, ph, 16);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    drawRoundedRect(ctx, px + 8, py + 8, photoBoxW - 16, ph - 46, 10);
    ctx.clip();
    // Cover-crop photo cleanly
    const imgRatio = photoImg.width / photoImg.height;
    const boxW = photoBoxW - 16;
    const boxH = ph - 46;
    const boxRatio = boxW / boxH;
    let drawW = boxW;
    let drawH = boxH;
    let offsetX = px + 8;
    let offsetY = py + 8;
    if (imgRatio > boxRatio) {
      drawW = boxH * imgRatio;
      offsetX -= (drawW - boxW) / 2;
    } else {
      drawH = boxW / imgRatio;
      offsetY -= (drawH - boxH) / 2;
    }
    ctx.drawImage(photoImg, offsetX, offsetY, drawW, drawH);
    ctx.restore();

    ctx.fillStyle = palette.muted;
    ctx.font = `600 13px ${fontMono}`;
    ctx.fillText('SACRED MEMORY SNAPSHOT', px + 14, py + ph - 28);
  }

  if (summary.highlights.length === 0) {
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, pad, cursorY, highlightsW, Math.min(180, contentAreaH), 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.muted;
    ctx.font = `500 18px ${fontSans}`;
    ctx.fillText(
      'Performing daily Sankalpa rituals and recording reflections along the sacred ghats.',
      pad + 24,
      cursorY + 34
    );
  } else {
    const itemsToDraw = isPortrait
      ? summary.highlights.slice(0, 2)
      : summary.highlights.slice(0, 1);
    const cardGap = 18;
    const eachH =
      itemsToDraw.length === 2
        ? Math.min(240, (contentAreaH - cardGap) / 2)
        : Math.min(250, contentAreaH);

    itemsToDraw.forEach((hl, i) => {
      const cy = cursorY + i * (eachH + cardGap);
      ctx.fillStyle = palette.surface;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, pad, cy, highlightsW, eachH, 16);
      ctx.fill();
      ctx.stroke();

      // Left thin accent bar inside card
      ctx.fillStyle = i === 0 ? palette.accent : palette.blue;
      ctx.fillRect(pad + 18, cy + 20, 4, eachH - 40);

      ctx.fillStyle = palette.accent;
      ctx.font = `700 14px ${fontMono}`;
      const meta = `${hl.dateKey}${hl.mood ? ` · ${hl.mood.toUpperCase()}` : ''}${
        hl.ghatName ? ` · ${hl.ghatName}` : ''
      }`;
      ctx.fillText(meta, pad + 34, cy + 22);

      ctx.fillStyle = palette.text;
      ctx.font = `700 20px ${fontSans}`;
      const titleLines = wrapTextLines(ctx, hl.ritualTitle, highlightsW - 56, 1);
      ctx.fillText(titleLines[0] || hl.ritualTitle, pad + 34, cy + 46);

      ctx.fillStyle = palette.muted;
      ctx.font = `400 ${isPortrait ? 18 : 17}px ${fontSans}`;
      const maxBodyLines = isPortrait ? 4 : 3;
      const bodyLines = wrapTextLines(ctx, `"${hl.reflection}"`, highlightsW - 56, maxBodyLines);
      bodyLines.forEach((line, li) => {
        ctx.fillText(line, pad + 34, cy + 82 + li * 26);
      });
    });
  }

  // Footer Branding Line
  const footerY = H - 46;
  ctx.fillStyle = palette.border;
  ctx.fillRect(pad, footerY - 14, innerW, 1);

  ctx.fillStyle = palette.muted;
  ctx.font = `600 14px ${fontMono}`;
  ctx.fillText('AKHANDA PUSHKAR · SACRED PILGRIMAGE COMPANION', pad, footerY);

  ctx.fillStyle = palette.accent;
  const tagTxt = '#Pushkaralu  #DailySadhana';
  ctx.fillText(tagTxt, W - pad - ctx.measureText(tagTxt).width, footerY);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode milestone PNG.'));
    }, 'image/png');
  });

  const safeSlug = summary.pilgrimName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'pilgrim';
  const filename = `milestone-summary-${safeSlug}-${summary.generatedDate}.png`;

  return { dataUrl, blob, filename };
}
