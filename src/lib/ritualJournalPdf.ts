import { jsPDF } from 'jspdf';
import {
  DailyRitualItem,
  RitualJournalEntry,
  RitualProgressRecord,
  RitualReflectionMood,
  SPIRITUAL_MOOD_OPTIONS,
  DEFAULT_DAILY_RITUALS,
  getTodayDateKey,
  loadCachedJournalCoordinates,
} from './dailyRituals';
import {
  getAllIndexedDbRitualRecords,
  getAllLocalRitualRecords,
} from './offlineProfileSync';
import { Language } from '../types';
import { getLocalizedText } from './translations';

export interface ExportRitualJournalPdfParams {
  pilgrimName: string;
  homeCity?: string;
  activeSankalpaLabel: string;
  ghatName: string;
  eventLabel: string;
  currentRecord: RitualProgressRecord;
  sankalpaFilterId?: string;
  sankalpaLabels?: Record<string, string>;
  language?: Language;
}

interface FlattenedJournalPdfItem {
  dateKey: string;
  journalKey: string;
  entry: RitualJournalEntry;
  ritualTitle: string;
  timeWindow: string;
}

interface MoodPrintPalette {
  fill: [number, number, number];
  border: [number, number, number];
  text: [number, number, number];
  label: string;
}

const MOOD_PRINT_PALETTES: Record<RitualReflectionMood | 'Untagged', MoodPrintPalette> = {
  Peaceful: {
    fill: [236, 253, 245],
    border: [110, 231, 183],
    text: [6, 95, 70],
    label: 'Peaceful',
  },
  Grateful: {
    fill: [255, 251, 235],
    border: [252, 211, 77],
    text: [146, 64, 14],
    label: 'Grateful',
  },
  Devoted: {
    fill: [255, 247, 237],
    border: [253, 186, 116],
    text: [154, 52, 18],
    label: 'Devoted',
  },
  Reflective: {
    fill: [239, 246, 255],
    border: [147, 197, 253],
    text: [30, 64, 175],
    label: 'Reflective',
  },
  Overwhelmed: {
    fill: [255, 241, 242],
    border: [253, 164, 175],
    text: [159, 18, 57],
    label: 'Overwhelmed',
  },
  Untagged: {
    fill: [248, 250, 252],
    border: [203, 213, 225],
    text: [71, 85, 105],
    label: 'Untagged',
  },
};

function sanitizePdfText(raw: string): string {
  return (raw || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/\u00B0/g, ' deg')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasComplexIndicScript(text: string): boolean {
  return /[\u0900-\u097F\u0C00-\u0C7F\u0980-\u09FF\u0B80-\u0BFF]/.test(text);
}

function renderUnicodeBlockToDataUrl(
  text: string,
  maxWidthPt: number,
  fontSizePt: number,
  colorHex: string,
  bold = false
): { dataUrl: string; widthPt: number; heightPt: number } | null {
  if (typeof document === 'undefined') return null;
  try {
    const scale = 2;
    const pxPerPt = 96 / 72;
    const maxWidthPx = Math.max(120, Math.floor(maxWidthPt * pxPerPt));
    const fontSizePx = Math.round(fontSizePt * pxPerPt);
    const lineHeightPx = Math.round(fontSizePx * 1.45);
    const fontStr = `${bold ? '700' : '400'} ${fontSizePx}px system-ui, -apple-system, "Segoe UI", sans-serif`;

    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');
    if (!mCtx) return null;
    mCtx.font = fontStr;

    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    words.forEach((word) => {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (mCtx.measureText(testLine).width > maxWidthPx && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });
    if (currentLine) lines.push(currentLine);
    if (lines.length === 0) lines.push('');

    const totalHeightPx = Math.max(lineHeightPx, lines.length * lineHeightPx + 4);
    const canvas = document.createElement('canvas');
    canvas.width = maxWidthPx * scale;
    canvas.height = totalHeightPx * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.fillStyle = colorHex;
    ctx.font = fontStr;
    ctx.textBaseline = 'top';
    lines.forEach((line, idx) => {
      ctx.fillText(line, 0, idx * lineHeightPx);
    });

    return {
      dataUrl: canvas.toDataURL('image/png'),
      widthPt: maxWidthPt,
      heightPt: totalHeightPx / pxPerPt,
    };
  } catch {
    return null;
  }
}

function loadImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number; format: 'JPEG' | 'PNG' | 'WEBP' } | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const format: 'JPEG' | 'PNG' | 'WEBP' = dataUrl.startsWith('data:image/png')
        ? 'PNG'
        : dataUrl.startsWith('data:image/webp')
        ? 'WEBP'
        : 'JPEG';
      resolve({
        width: img.naturalWidth || 400,
        height: img.naturalHeight || 300,
        format,
      });
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function buildRitualLookup(
  records: Record<string, RitualProgressRecord>
): Map<string, DailyRitualItem> {
  const map = new Map<string, DailyRitualItem>();
  DEFAULT_DAILY_RITUALS.forEach((r) => map.set(r.id, r));
  Object.values(records).forEach((rec) => {
    (rec?.customRituals || []).forEach((r) => {
      if (r?.id) map.set(r.id, r);
    });
  });
  return map;
}

function mergeRecordMaps(
  baseRecords: Record<string, RitualProgressRecord>,
  overrideRecords: Record<string, RitualProgressRecord>
): Record<string, RitualProgressRecord> {
  const merged: Record<string, RitualProgressRecord> = { ...baseRecords };
  Object.entries(overrideRecords).forEach(([dateKey, rec]) => {
    if (!rec) return;
    const prev = merged[dateKey];
    if (!prev) {
      merged[dateKey] = rec;
      return;
    }
    merged[dateKey] = {
      ...prev,
      ...rec,
      journals: {
        ...(prev.journals || {}),
        ...(rec.journals || {}),
      },
      memories: {
        ...(prev.memories || {}),
        ...(rec.memories || {}),
      },
      customRituals:
        (rec.customRituals || []).length >= (prev.customRituals || []).length
          ? rec.customRituals
          : prev.customRituals,
    };
  });
  return merged;
}

function extractEntriesFromRecordMap(
  allRecords: Record<string, RitualProgressRecord>,
  sankalpaFilterId?: string,
  language: Language = 'en'
): FlattenedJournalPdfItem[] {
  const ritualMap = buildRitualLookup(allRecords);
  const coordCache = loadCachedJournalCoordinates();
  const items: FlattenedJournalPdfItem[] = [];

  Object.entries(allRecords)
    .sort(([a], [b]) => b.localeCompare(a))
    .forEach(([dateKey, rec]) => {
      if (!rec?.journals) return;
      Object.entries(rec.journals).forEach(([journalKey, rawEntry]) => {
        if (!rawEntry) return;
        if (sankalpaFilterId && rawEntry.sankalpaTagId !== sankalpaFilterId) return;
        const ritual = ritualMap.get(rawEntry.ritualId);
        const cacheCoords =
          rawEntry.coordinates || coordCache[`${dateKey}::${journalKey}`];
        const entry: RitualJournalEntry = cacheCoords
          ? { ...rawEntry, coordinates: cacheCoords }
          : rawEntry;
        const resolvedTitle = ritual
          ? getLocalizedText(ritual.title, language) || ritual.title.en
          : 'Sacred Pilgrimage Ritual';
        items.push({
          dateKey,
          journalKey,
          entry,
          ritualTitle: resolvedTitle,
          timeWindow: ritual?.timeWindow || 'Daily Observance',
        });
      });
    });

  return items;
}

export function collectJournalEntriesForPdf(
  currentRecord: RitualProgressRecord,
  sankalpaFilterId?: string,
  language: Language = 'en'
): FlattenedJournalPdfItem[] {
  const localRecords = getAllLocalRitualRecords();
  const merged = currentRecord?.dateKey
    ? mergeRecordMaps(localRecords, { [currentRecord.dateKey]: currentRecord })
    : localRecords;
  return extractEntriesFromRecordMap(merged, sankalpaFilterId, language);
}

export async function exportRitualJournalPdf(
  params: ExportRitualJournalPdfParams
): Promise<{
  count: number;
  filename: string;
  emotionalTagCounts: Record<string, number>;
}> {
  const localRecords = getAllLocalRitualRecords();
  const idbRecords = await getAllIndexedDbRitualRecords().catch(() => ({}));
  let allRecords = mergeRecordMaps(idbRecords, localRecords);
  if (params.currentRecord?.dateKey) {
    allRecords = mergeRecordMaps(allRecords, {
      [params.currentRecord.dateKey]: params.currentRecord,
    });
  }

  const items = extractEntriesFromRecordMap(
    allRecords,
    params.sankalpaFilterId,
    params.language || 'en'
  );
  const todayKey = getTodayDateKey();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 40;
  const contentWidth = pageWidth - marginX * 2;
  const footerReserved = 42;

  let cursorY = 0;

  // Clean, ink-efficient printable header on white paper
  const drawPrintableHeader = () => {
    doc.setFillColor(234, 88, 12); // #ea580c Saffron hairline accent rule
    doc.rect(0, 0, pageWidth, 4, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text('PILGRIM RITUAL JOURNAL ARCHIVE', marginX, 34);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      sanitizePdfText(
        `${params.eventLabel} | Printable Spiritual Reflections & Emotional Tags`
      ),
      marginX,
      50
    );

    const scopeLabel = params.sankalpaFilterId
      ? `Sankalpa: ${params.activeSankalpaLabel}`
      : 'Scope: All Past Entries Across All Dates & Tags';
    const pilgrimMeta = sanitizePdfText(
      `Pilgrim: ${params.pilgrimName}${
        params.homeCity ? ` (${params.homeCity})` : ''
      } | ${scopeLabel}`
    );
    const metaWrapped = doc.splitTextToSize(pilgrimMeta, contentWidth);
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(metaWrapped, marginX, 65);

    const headerBottom = 65 + metaWrapped.length * 11 + 4;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(marginX, headerBottom, pageWidth - marginX, headerBottom);

    cursorY = headerBottom + 16;
  };

  const ensureSpace = (neededPt: number) => {
    if (cursorY + neededPt > pageHeight - footerReserved) {
      doc.addPage();
      cursorY = 40;
    }
  };

  drawPrintableHeader();

  // Compute compiled metrics & emotional tag counts across all past entries
  const photoCount = items.filter((i) => Boolean(i.entry.photo?.dataUrl)).length;
  const audioCount = items.filter((i) => Boolean(i.entry.audio?.dataUrl)).length;
  const distinctDays = new Set(items.map((i) => i.dateKey)).size;

  const emotionalTagCounts: Record<string, number> = {};
  SPIRITUAL_MOOD_OPTIONS.forEach((opt) => {
    emotionalTagCounts[opt.id] = 0;
  });
  let untaggedCount = 0;
  items.forEach((item) => {
    const mood = item.entry.mood;
    if (mood && emotionalTagCounts[mood] !== undefined) {
      emotionalTagCounts[mood] += 1;
    } else if (mood) {
      emotionalTagCounts[mood] = (emotionalTagCounts[mood] || 0) + 1;
    } else {
      untaggedCount += 1;
    }
  });
  if (untaggedCount > 0) {
    emotionalTagCounts['Untagged'] = untaggedCount;
  }

  // Summary Metadata + Emotional Tags Breakdown Box
  const activeMoodRows = Object.entries(emotionalTagCounts).filter(
    ([, count]) => count > 0
  );
  const summaryBoxHeight = activeMoodRows.length > 0 ? 86 : 50;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.75);
  doc.roundedRect(marginX, cursorY, contentWidth, summaryBoxHeight, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('PAST ENTRIES', marginX + 14, cursorY + 16);
  doc.text('DAYS RECORDED', marginX + 122, cursorY + 16);
  doc.text('PHOTOS', marginX + 230, cursorY + 16);
  doc.text('AUDIO NOTES', marginX + 312, cursorY + 16);
  doc.text('COMPILED ON', marginX + 410, cursorY + 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(String(items.length), marginX + 14, cursorY + 34);
  doc.text(
    String(Math.max(distinctDays, items.length > 0 ? 1 : 0)),
    marginX + 122,
    cursorY + 34
  );
  doc.text(String(photoCount), marginX + 230, cursorY + 34);
  doc.text(String(audioCount), marginX + 312, cursorY + 34);
  doc.setFontSize(10);
  doc.text(todayKey, marginX + 410, cursorY + 34);

  if (activeMoodRows.length > 0) {
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX + 14, cursorY + 44, pageWidth - marginX - 14, cursorY + 44);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('EMOTIONAL TAGS SUMMARY:', marginX + 14, cursorY + 60);

    let chipX = marginX + 132;
    const chipY = cursorY + 51;
    activeMoodRows.forEach(([moodKey, count]) => {
      const palette =
        MOOD_PRINT_PALETTES[moodKey as RitualReflectionMood | 'Untagged'] ||
        MOOD_PRINT_PALETTES.Untagged;
      const chipLabel = `${palette.label}: ${count}`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      const chipWidth = Math.max(58, doc.getTextWidth(chipLabel) + 14);
      if (chipX + chipWidth <= pageWidth - marginX - 12) {
        doc.setFillColor(...palette.fill);
        doc.setDrawColor(...palette.border);
        doc.setLineWidth(0.75);
        doc.roundedRect(chipX, chipY, chipWidth, 17, 4, 4, 'FD');
        doc.setTextColor(...palette.text);
        doc.text(chipLabel, chipX + 7, chipY + 11.5);
        chipX += chipWidth + 6;
      }
    });
  }

  cursorY += summaryBoxHeight + 18;

  if (items.length === 0) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginX, cursorY, contentWidth, 74, 5, 5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('No Ritual Journal entries recorded yet.', marginX + 16, cursorY + 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    const emptyMsg = doc.splitTextToSize(
      'Mark any daily ritual complete and write or dictate a reflection with an emotional tag in your Ritual Journal to compile it into your printable pilgrimage archive.',
      contentWidth - 32
    );
    doc.text(emptyMsg, marginX + 16, cursorY + 46);
  }

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const { entry, dateKey, ritualTitle, timeWindow } = item;

    const rawTitle = sanitizePdfText(ritualTitle);
    const isIndicTitle = hasComplexIndicScript(ritualTitle);
    const titleLines = isIndicTitle
      ? []
      : doc.splitTextToSize(rawTitle, contentWidth - 28);
    const indicTitleBlock = isIndicTitle
      ? renderUnicodeBlockToDataUrl(ritualTitle, contentWidth - 28, 11.5, '#0f172a', true)
      : null;
    const titleHeight = indicTitleBlock
      ? indicTitleBlock.heightPt
      : Math.max(15, titleLines.length * 15);

    const sankalpaDisplay =
      params.sankalpaLabels?.[entry.sankalpaTagId] ||
      (entry.sankalpaTagId === 'default-sankalpa' ? 'Family Sankalpa' : '');
    const coordNote = entry.coordinates
      ? entry.coordinates.geoLat && entry.coordinates.geoLng
        ? ` | Coords: ${entry.coordinates.geoLat.toFixed(4)}N, ${entry.coordinates.geoLng.toFixed(4)}E`
        : ` | Map Pos: (${entry.coordinates.x}%, ${entry.coordinates.y}%)`
      : '';
    const audioNote = entry.audio
      ? ` | Audio Note: ${Math.max(1, Math.round(entry.audio.durationSeconds))}s @ ${entry.audio.recordedAt}`
      : '';
    const ghatMetaRaw = sanitizePdfText(
      `Location: ${entry.ghatName || params.ghatName}${
        sankalpaDisplay ? ` | Sankalpa: ${sankalpaDisplay}` : ''
      }${coordNote}${audioNote}`
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const ghatMetaLines = doc.splitTextToSize(ghatMetaRaw, contentWidth - 28);
    const ghatMetaHeight = Math.max(11, ghatMetaLines.length * 11.5);

    const rawReflection =
      entry.reflection?.trim() ||
      (entry.audio
        ? 'Voice audio reflection recorded (saved in offline Pilgrim Vault).'
        : 'Camera memory entry recorded.');
    const isIndicReflection = hasComplexIndicScript(rawReflection);
    const sanitizedReflection = sanitizePdfText(rawReflection);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const reflectionLines = isIndicReflection
      ? []
      : doc.splitTextToSize(sanitizedReflection, contentWidth - 28);
    const indicBlock = isIndicReflection
      ? renderUnicodeBlockToDataUrl(rawReflection, contentWidth - 28, 10, '#1e293b')
      : null;
    const reflectionHeight = indicBlock
      ? indicBlock.heightPt
      : Math.max(14, reflectionLines.length * 14);

    let photoInfo: {
      dataUrl: string;
      drawW: number;
      drawH: number;
      format: 'JPEG' | 'PNG' | 'WEBP';
      caption: string;
      capturedAt: string;
    } | null = null;

    if (entry.photo?.dataUrl) {
      const dims = await loadImageDimensions(entry.photo.dataUrl);
      if (dims) {
        const maxW = 185;
        const maxH = 130;
        const ratio = Math.min(maxW / dims.width, maxH / dims.height);
        photoInfo = {
          dataUrl: entry.photo.dataUrl,
          drawW: Math.max(60, Math.round(dims.width * ratio)),
          drawH: Math.max(45, Math.round(dims.height * ratio)),
          format: dims.format,
          caption: sanitizePdfText(entry.photo.caption || 'Ritual Camera Memory'),
          capturedAt: sanitizePdfText(entry.photo.capturedAt || entry.updatedAt),
        };
      }
    }

    const photoSectionHeight = photoInfo ? photoInfo.drawH + 26 : 0;
    const headerRowHeight = 28;
    const bodyPaddingTop = 12;
    const cardHeight =
      headerRowHeight +
      titleHeight +
      4 +
      ghatMetaHeight +
      10 +
      bodyPaddingTop +
      reflectionHeight +
      photoSectionHeight +
      14;

    ensureSpace(cardHeight + 12);

    // Clean Printable Entry Card (White background, subtle 0.75pt border, no toner-heavy fill)
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.roundedRect(marginX, cursorY, contentWidth, cardHeight, 5, 5, 'FD');

    // Entry Index, Date & Time Window on Left
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 64, 175);
    const metaLine = sanitizePdfText(
      `ENTRY #${idx + 1}  |  ${dateKey} at ${entry.updatedAt}  |  ${timeWindow}`
    );
    doc.text(metaLine, marginX + 14, cursorY + 18);

    // Emotional Tag Pill Badge on Right
    const moodKey = (entry.mood || 'Untagged') as RitualReflectionMood | 'Untagged';
    const moodPalette =
      MOOD_PRINT_PALETTES[moodKey] || MOOD_PRINT_PALETTES.Untagged;
    const moodBadgeLabel = entry.mood
      ? `Mood: ${moodPalette.label}`
      : 'Mood: Untagged';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    const badgeW = Math.max(76, doc.getTextWidth(moodBadgeLabel) + 14);
    const badgeX = pageWidth - marginX - 14 - badgeW;
    const badgeY = cursorY + 8;
    doc.setFillColor(...moodPalette.fill);
    doc.setDrawColor(...moodPalette.border);
    doc.setLineWidth(0.75);
    doc.roundedRect(badgeX, badgeY, badgeW, 16, 4, 4, 'FD');
    doc.setTextColor(...moodPalette.text);
    doc.text(moodBadgeLabel, badgeX + 7, badgeY + 11);

    // Ritual Title
    const titleY = cursorY + 34;
    if (indicTitleBlock) {
      doc.addImage(
        indicTitleBlock.dataUrl,
        'PNG',
        marginX + 14,
        titleY - 9,
        indicTitleBlock.widthPt,
        indicTitleBlock.heightPt
      );
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(15, 23, 42);
      doc.text(titleLines, marginX + 14, titleY);
    }

    // Ghat Location + Sankalpa + Coords
    const metaY = titleY + titleHeight + 1;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(ghatMetaLines, marginX + 14, metaY);

    // Divider above reflection body
    const dividerY = metaY + ghatMetaHeight + 2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.6);
    doc.line(marginX + 14, dividerY, pageWidth - marginX - 14, dividerY);

    // Reflection Prose Body
    const bodyY = dividerY + 15;
    if (indicBlock) {
      doc.addImage(
        indicBlock.dataUrl,
        'PNG',
        marginX + 14,
        bodyY - 9,
        indicBlock.widthPt,
        indicBlock.heightPt
      );
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text(reflectionLines, marginX + 14, bodyY);
    }

    // Embedded Photo Memory (if attached)
    if (photoInfo) {
      const photoY = bodyY + reflectionHeight + 8;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(
        marginX + 14,
        photoY - 4,
        contentWidth - 28,
        photoInfo.drawH + 14,
        4,
        4,
        'FD'
      );
      doc.addImage(
        photoInfo.dataUrl,
        photoInfo.format,
        marginX + 22,
        photoY + 3,
        photoInfo.drawW,
        photoInfo.drawH
      );

      const captionX = marginX + 22 + photoInfo.drawW + 14;
      const captionMaxW = Math.max(100, contentWidth - 42 - photoInfo.drawW - 14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text('ATTACHED RITUAL PHOTO', captionX, photoY + 16);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const captionLines = doc.splitTextToSize(photoInfo.caption, captionMaxW);
      doc.text(captionLines.slice(0, 4), captionX, photoY + 32);

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Captured at ${photoInfo.capturedAt}`,
        captionX,
        photoY + photoInfo.drawH - 2
      );
    }

    cursorY += cardHeight + 12;
  }

  // Page Numbers & Printable Footer Stamp
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.75);
    doc.line(marginX, pageHeight - 30, pageWidth - marginX, pageHeight - 30);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(
        `Pilgrim Ritual Journal Archive | ${params.pilgrimName} | Exported ${todayKey}`
      ),
      marginX,
      pageHeight - 16
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 16, {
      align: 'right',
    });
  }

  const filename = `pilgrim-ritual-journal-${todayKey}.pdf`;
  doc.save(filename);
  return { count: items.length, filename, emotionalTagCounts };
}
