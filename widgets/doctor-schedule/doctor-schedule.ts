import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { SignalWatcher } from '@lit-labs/signals';

interface TimeRange {
  startHour: number;
  endHour: number;
  label: string;
}

interface DayRow {
  day: string;
  ranges: TimeRange[];
  rawText: string;
}

const DAY_DEFS = [
  { keys: ['maandag', 'monday', 'ma', 'mon'], nl: 'Maandag', en: 'Monday' },
  { keys: ['dinsdag', 'tuesday', 'di', 'tue'], nl: 'Dinsdag', en: 'Tuesday' },
  { keys: ['woensdag', 'wednesday', 'wo', 'wed'], nl: 'Woensdag', en: 'Wednesday' },
  { keys: ['donderdag', 'thursday', 'do', 'thu'], nl: 'Donderdag', en: 'Thursday' },
  { keys: ['vrijdag', 'friday', 'vr', 'fri'], nl: 'Vrijdag', en: 'Friday' },
];
const MIN_HOUR = 6;
const MAX_HOUR = 22;
const TOTAL_HOURS = MAX_HOUR - MIN_HOUR;

function parseHourToken(token: string): number | null {
  const clean = token
    .trim()
    .replace(/[uUh.]/gi, ':')
    .replace(/:+$/, '');
  const parts = clean.split(':').map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return null;
  const h = parseInt(parts[0], 10);
  if (Number.isNaN(h) || h < 0 || h > 24) return null;
  let m = 0;
  if (parts.length > 1) {
    const parsedMin = parseInt(parts[1], 10);
    if (Number.isNaN(parsedMin) || parsedMin < 0 || parsedMin >= 60) return null;
    m = parsedMin;
  }
  return h + m / 60;
}

function parseRanges(text: string): TimeRange[] {
  const ranges: TimeRange[] = [];
  const regex = /(\d{1,2}(?:[:.uUh]\d{1,2})?)\s*(?:u\b)?\s*(?:-|tot|to|–|—)\s*(\d{1,2}(?:[:.uUh]\d{1,2})?)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const start = parseHourToken(match[1]);
    const end = parseHourToken(match[2]);
    if (start !== null && end !== null && end > start) {
      ranges.push({
        startHour: Math.max(MIN_HOUR, Math.min(MAX_HOUR, start)),
        endHour: Math.max(MIN_HOUR, Math.min(MAX_HOUR, end)),
        label: match[0].trim(),
      });
    }
  }
  return ranges;
}

function parseSlotsAttribute(slotsAttr: string, isNL: boolean): DayRow[] {
  const byIdx = new Map<number, string>();
  const entries = (slotsAttr || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const entry of entries) {
    const idx = entry.indexOf(':');
    if (idx <= 0) continue;
    const rawDay = entry.slice(0, idx).trim().toLowerCase();
    const val = entry.slice(idx + 1).trim();
    const dayIdx = DAY_DEFS.findIndex((d) => d.keys.includes(rawDay));
    if (dayIdx >= 0) byIdx.set(dayIdx, val);
  }

  return DAY_DEFS.map((d, idx) => {
    const raw = byIdx.get(idx) || '';
    return {
      day: isNL ? d.nl : d.en,
      ranges: raw ? parseRanges(raw) : [],
      rawText: raw,
    };
  });
}

@customElement('doctor-schedule')
export class DoctorSchedule extends SignalWatcher(LitElement) {
  protected createRenderRoot() {
    return this;
  }

  @property({ type: String })
  slots = '';

  @property({ type: String })
  heading = '';

  render() {
    const docLang = (document.documentElement.lang || 'en').toLowerCase();
    const isNL = docLang.startsWith('nl') || /\b(maandag|dinsdag|woensdag|donderdag|vrijdag)\b/i.test(this.slots);
    const title = this.heading || (isNL ? 'Raadplegingen' : 'Consultation Hours');
    const rows = parseSlotsAttribute(this.slots, isNL);
    const hours = [6, 8, 10, 12, 14, 16, 18, 20, 22];

    return html`
      <section class="doctor-schedule" aria-label=${title}>
        ${title ? html`<h3 class="doctor-schedule-heading">${title}</h3>` : ''}
        <div class="doctor-schedule-grid" role="table" aria-label=${title}>
          <div class="doctor-schedule-header" role="row">
            <div class="doctor-schedule-day-col" role="columnheader">${isNL ? 'Dag' : 'Day'}</div>
            <div class="doctor-schedule-axis" role="columnheader" aria-label="06:00 - 22:00">
              ${hours.map(
                (h) => html`<span class="doctor-schedule-tick" style="left:${((h - MIN_HOUR) / TOTAL_HOURS) * 100}%">${String(h).padStart(2, '0')}h</span>`
              )}
            </div>
            <div class="doctor-schedule-summary-col" role="columnheader">${isNL ? 'Uren' : 'Hours'}</div>
          </div>
          ${rows.map(
            (row) => html`
              <div class="doctor-schedule-row" role="row">
                <div class="doctor-schedule-day-col" role="rowheader">${row.day}</div>
                <div class="doctor-schedule-track" role="cell" aria-label=${row.rawText || (isNL ? 'Geen raadpleging' : 'No consultations')}>
                  ${row.ranges.map((rg) => {
                    const left = ((rg.startHour - MIN_HOUR) / TOTAL_HOURS) * 100;
                    const width = ((rg.endHour - rg.startHour) / TOTAL_HOURS) * 100;
                    return html`<span
                      class="doctor-schedule-bar"
                      style="left:${left.toFixed(2)}%;width:${Math.max(width, 2).toFixed(2)}%;"
                      title="${row.day}: ${rg.label}"
                    ></span>`;
                  })}
                </div>
                <div class="doctor-schedule-summary-col" role="cell">
                  ${row.rawText ? html`<span>${row.rawText}</span>` : html`<span class="muted">—</span>`}
                </div>
              </div>
            `
          )}
        </div>
      </section>
    `;
  }
}
