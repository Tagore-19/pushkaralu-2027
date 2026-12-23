import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Share2,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  Sun,
  Moon,
  LayoutGrid,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import {
  DailyGoalMetrics,
  RitualProgressRecord,
} from '../lib/dailyRituals';
import {
  MilestoneCardAspect,
  MilestoneCardTheme,
  buildMilestoneShareCaption,
  buildMilestoneSummaryData,
  renderMilestoneSummaryPng,
} from '../lib/milestoneSummaryCard';

interface MilestoneShareModalProps {
  isOpen: boolean;
  onClose: () => void;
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
}

export const MilestoneShareModal: React.FC<MilestoneShareModalProps> = ({
  isOpen,
  onClose,
  pilgrimName,
  homeCity,
  eventLabel,
  sankalpaLabel,
  ghatName,
  currentRecord,
  todayCompletedCount,
  todayTotalCount,
  todayPercentage,
  dailyGoalMetrics,
}) => {
  const [aspect, setAspect] = useState<MilestoneCardAspect>('portrait');
  const [cardTheme, setCardTheme] = useState<MilestoneCardTheme>('light');
  const [includeCity, setIncludeCity] = useState(true);
  const [includePhoto, setIncludePhoto] = useState(true);

  const [renderedCard, setRenderedCard] = useState<{
    dataUrl: string;
    blob: Blob;
    filename: string;
  } | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);

  const summary = useMemo(() => {
    if (!isOpen) return null;
    return buildMilestoneSummaryData({
      pilgrimName,
      homeCity,
      eventLabel,
      sankalpaLabel,
      ghatName,
      currentRecord,
      todayCompletedCount,
      todayTotalCount,
      todayPercentage,
      dailyGoalMetrics,
    });
  }, [
    isOpen,
    pilgrimName,
    homeCity,
    eventLabel,
    sankalpaLabel,
    ghatName,
    currentRecord,
    todayCompletedCount,
    todayTotalCount,
    todayPercentage,
    dailyGoalMetrics,
  ]);

  const [captionText, setCaptionText] = useState('');

  useEffect(() => {
    if (summary) {
      setCaptionText(buildMilestoneShareCaption(summary));
    }
  }, [summary]);

  useEffect(() => {
    if (!isOpen || !summary) return;
    let cancelled = false;
    setIsRendering(true);
    setStatusMessage(null);

    renderMilestoneSummaryPng(summary, {
      aspect,
      theme: cardTheme,
      includeCity,
      includePhoto,
    })
      .then((res) => {
        if (!cancelled) {
          setRenderedCard(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatusMessage({
            type: 'error',
            text: 'Unable to render milestone image. Please try another layout.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, summary, aspect, cardTheme, includeCity, includePhoto]);

  if (!isOpen || !summary) return null;

  const showNotice = (type: 'success' | 'info' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const handleNativeShare = async () => {
    if (!renderedCard) return;
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    try {
      const file = new File([renderedCard.blob], renderedCard.filename, {
        type: 'image/png',
      });
      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({
          title: `${summary.pilgrimName} · Pilgrimage Milestone Summary`,
          text: captionText,
          files: [file],
        });
        showNotice('success', 'Milestone summary shared successfully.');
        return;
      }
      if (nav.share) {
        await nav.share({
          title: `${summary.pilgrimName} · Pilgrimage Milestone Summary`,
          text: captionText,
        });
        showNotice(
          'info',
          'Shared caption text. Use Download PNG to attach the image card on desktop browsers.'
        );
        return;
      }
      showNotice(
        'info',
        'Direct Web Share is unavailable in this browser frame. Use Download PNG or Copy Image + Social links below.'
      );
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      showNotice(
        'info',
        'Browser blocked inline share sheet. Use Download PNG or Copy Image to share on your social platform.'
      );
    }
  };

  const handleCopyImage = async () => {
    if (!renderedCard) return;
    try {
      const ClipboardItemCtor = (
        window as unknown as {
          ClipboardItem?: new (items: Record<string, Blob>) => ClipboardItem;
        }
      ).ClipboardItem;

      if (navigator.clipboard?.write && ClipboardItemCtor) {
        await navigator.clipboard.write([
          new ClipboardItemCtor({ 'image/png': renderedCard.blob }),
        ]);
        setCopiedImage(true);
        showNotice('success', 'Milestone PNG copied to clipboard — paste directly into WhatsApp, X, or Instagram.');
        window.setTimeout(() => setCopiedImage(false), 2600);
      } else {
        showNotice(
          'info',
          'Image clipboard copy is not supported here. Click Download PNG to save the image file.'
        );
      }
    } catch {
      showNotice(
        'info',
        'Clipboard image permission blocked in preview frame. Use Download PNG instead.'
      );
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard?.writeText(captionText);
      setCopiedCaption(true);
      showNotice('success', 'Milestone caption copied to clipboard.');
      window.setTimeout(() => setCopiedCaption(false), 2400);
    } catch {
      showNotice('error', 'Unable to copy caption automatically.');
    }
  };

  const encodedCaption = encodeURIComponent(captionText);
  const socialLinks = [
    {
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedCaption}`,
    },
    {
      label: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?text=${encodedCaption}`,
    },
    {
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodeURIComponent(
        window.location.origin
      )}&text=${encodedCaption}`,
    },
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/feed/?shareActive=true&text=${encodedCaption}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="milestone-share-title"
    >
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="milestone-share-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Share Pilgrimage Milestone Summary
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate a high-resolution PNG card of your ritual progress, daily goals &amp; journal highlights.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Milestone Share modal"
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: 2 Columns (Preview Left + Customize & Share Controls Right) */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start max-h-[82vh] overflow-y-auto">
          {/* Left 7 Cols: Live Rendered Card Preview */}
          <div className="lg:col-span-7 p-4 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center min-h-[340px]">
            {isRendering || !renderedCard ? (
              <div className="py-16 flex flex-col items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin text-orange-600" />
                <span>Generating Milestone Summary image...</span>
              </div>
            ) : (
              <img
                src={renderedCard.dataUrl}
                alt={`${summary.pilgrimName} Milestone Summary Card`}
                className={`rounded-xl border border-slate-300 dark:border-slate-700 shadow-md object-contain ${
                  aspect === 'portrait' ? 'max-h-[440px] w-auto' : 'w-full max-h-[380px]'
                }`}
              />
            )}
          </div>

          {/* Right 5 Cols: Customization & Social Platform Export */}
          <div className="lg:col-span-5 space-y-4">
            {/* Layout & Theme Options */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 text-xs">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                  Card Format
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAspect('portrait')}
                    className={`py-2 px-3 rounded-lg border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      aspect === 'portrait'
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Portrait (4:5)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspect('landscape')}
                    className={`py-2 px-3 rounded-lg border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      aspect === 'landscape'
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Wide (16:9)</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                  Card Theme
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCardTheme('light')}
                    className={`py-2 px-3 rounded-lg border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      cardTheme === 'light'
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Sanctuary Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardTheme('dark')}
                    className={`py-2 px-3 rounded-lg border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      cardTheme === 'dark'
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-700 dark:border-blue-700'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Midnight Slate</span>
                  </button>
                </div>
              </div>

              <div className="pt-1 flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCity}
                    onChange={(e) => setIncludeCity(e.target.checked)}
                    className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                  />
                  <span>Show home city on card</span>
                </label>

                {summary.latestPhotoDataUrl && (
                  <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePhoto}
                      onChange={(e) => setIncludePhoto(e.target.checked)}
                      className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                    />
                    <span>Include latest captured ritual photo</span>
                  </label>
                )}
              </div>
            </div>

            {/* Primary Image Export & Share Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={!renderedCard || isRendering}
                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Image &amp; Highlights</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                {renderedCard ? (
                  <a
                    href={renderedCard.dataUrl}
                    download={renderedCard.filename}
                    className="py-2 px-3 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PNG</span>
                  </a>
                ) : (
                  <span className="py-2 px-3 bg-slate-200 dark:bg-slate-800 text-slate-500 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                    <Download className="w-3.5 h-3.5" />
                    <span>Preparing...</span>
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleCopyImage}
                  disabled={!renderedCard || isRendering}
                  className="py-2 px-3 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 hover:border-orange-500 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedImage ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedImage ? 'PNG Copied' : 'Copy Image'}</span>
                </button>
              </div>
            </div>

            {/* Editable Social Post Caption + Copy */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="milestone-share-caption"
                  className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  Social Post Caption
                </label>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedCaption ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCaption ? 'Copied!' : 'Copy Caption'}</span>
                </button>
              </div>
              <textarea
                id="milestone-share-caption"
                rows={4}
                value={captionText}
                onChange={(e) => setCaptionText(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-[11px] text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* Direct Platform Share Links */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                Share Caption Directly On
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {socialLinks.map((platform) => (
                  <a
                    key={platform.label}
                    href={platform.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 px-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-1.5"
                  >
                    <span>{platform.label}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            </div>

            {statusMessage && (
              <div
                className={`p-2.5 rounded-xl border text-[11px] font-semibold ${
                  statusMessage.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                    : statusMessage.type === 'error'
                    ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                    : 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-300'
                }`}
              >
                {statusMessage.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
