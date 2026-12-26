/**
 * Minimal RFC-4180-style CSV reader + quiz question import validation.
 * No dependencies — handles quoted fields, embedded commas/newlines and
 * doubled quotes ("") as exported by Excel/Google Sheets.
 */
/** Splits raw CSV text into rows of cell strings. */
export function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;
    let i = 0;
    const src = text.replace(/^\uFEFF/, ''); // strip BOM from Excel
    while (i < src.length) {
        const ch = src[i];
        if (inQuotes) {
            if (ch === '"') {
                if (src[i + 1] === '"') {
                    cell += '"';
                    i += 2;
                    continue;
                }
                inQuotes = false;
                i++;
                continue;
            }
            cell += ch;
            i++;
            continue;
        }
        if (ch === '"') {
            inQuotes = true;
            i++;
            continue;
        }
        if (ch === ',') {
            row.push(cell);
            cell = '';
            i++;
            continue;
        }
        if (ch === '\r') {
            i++;
            continue;
        }
        if (ch === '\n') {
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
            i++;
            continue;
        }
        cell += ch;
        i++;
    }
    row.push(cell);
    rows.push(row);
    // Drop fully-empty rows (Excel often pads with them).
    return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
const MAX_ROWS = 1000;
const MAX_QUESTION_LEN = 1000;
const MAX_CHOICE_LEN = 300;
const MAX_CHOICES = 8;
function mapHeader(cells) {
    const norm = cells.map((c) => c.trim().toLowerCase().replace(/[\s-]+/g, '_'));
    const question = norm.indexOf('question');
    const answer = norm.findIndex((c) => c === 'answer' || c === 'correct' || c === 'correct_answer');
    if (question === -1)
        return 'Missing a "question" column.';
    if (answer === -1)
        return 'Missing an "answer" column (letter like B, or 1-based number).';
    const colByOption = new Map(); // option letter index -> column
    for (let i = 0; i < norm.length; i++) {
        const m = /^option_([a-h])$/.exec(norm[i]);
        if (m)
            colByOption.set(m[1].charCodeAt(0) - 97, i);
    }
    const optionCols = [...colByOption.keys()].sort((a, b) => a - b).map((k) => colByOption.get(k));
    if (optionCols.length < 2) {
        return 'Need at least two "option_a", "option_b", … columns.';
    }
    return {
        question,
        options: optionCols,
        answer,
        points: norm.findIndex((c) => c === 'points'),
        timeSec: norm.findIndex((c) => c === 'time_sec' || c === 'time'),
    };
}
function letterToIndex(raw) {
    const v = raw.trim();
    if (/^[a-hA-H]$/.test(v))
        return v.toUpperCase().charCodeAt(0) - 65;
    if (/^\d+$/.test(v)) {
        const n = Number(v);
        return n >= 1 && n <= MAX_CHOICES ? n - 1 : null;
    }
    return null;
}
/**
 * Parses a quiz CSV upload. The header row must contain `question`,
 * `option_a`…`option_h` and `answer`; `points` and `time_sec` are optional.
 * Invalid rows are reported per line and skipped — good rows still return.
 */
export function parseQuizCsv(text) {
    const all = parseCsv(text);
    const issues = [];
    const rows = [];
    if (all.length === 0)
        return { rows, issues, total: 0 };
    const header = mapHeader(all[0]);
    if (typeof header === 'string')
        return { rows, issues: [{ line: 1, message: header }], total: 0 };
    const dataRows = all.slice(1, MAX_ROWS + 1);
    if (all.length - 1 > MAX_ROWS) {
        issues.push({ line: 1, message: `Too many rows — only the first ${MAX_ROWS} were read.` });
    }
    dataRows.forEach((cells, idx) => {
        const line = idx + 2;
        const question = (cells[header.question] ?? '').trim();
        if (!question) {
            issues.push({ line, message: 'Empty question — row skipped.' });
            return;
        }
        if (question.length > MAX_QUESTION_LEN) {
            issues.push({ line, message: `Question too long (${question.length} chars) — row skipped.` });
            return;
        }
        const choices = header.options.map((col) => (cells[col] ?? '').trim()).filter((c) => c !== '');
        if (choices.length < 2) {
            issues.push({ line, message: 'Fewer than 2 answers — row skipped.' });
            return;
        }
        if (choices.length > MAX_CHOICES) {
            issues.push({ line, message: `Too many answers (max ${MAX_CHOICES}) — row skipped.` });
            return;
        }
        if (choices.some((c) => c.length > MAX_CHOICE_LEN)) {
            issues.push({ line, message: 'An answer is too long (max 300 chars) — row skipped.' });
            return;
        }
        const answerRaw = (cells[header.answer] ?? '').trim();
        const answerIndex = letterToIndex(answerRaw);
        if (answerIndex === null || answerIndex >= choices.length) {
            issues.push({
                line,
                message: `"${answerRaw}" is not a valid answer for ${choices.length} options — row skipped.`,
            });
            return;
        }
        let points = 10;
        if (header.points !== -1 && (cells[header.points] ?? '').trim() !== '') {
            const p = Number(cells[header.points]);
            if (!Number.isInteger(p) || p < 1 || p > 100) {
                issues.push({ line, message: `Points must be 1-100 (got "${cells[header.points]}") - using 10.` });
            }
            else {
                points = p;
            }
        }
        let timeSec = null;
        if (header.timeSec !== -1 && (cells[header.timeSec] ?? '').trim() !== '') {
            const t = Number(cells[header.timeSec]);
            if (!Number.isInteger(t) || t < 1 || t > 3600) {
                issues.push({ line, message: `time_sec must be 1-3600 (got "${cells[header.timeSec]}") - ignored.` });
            }
            else {
                timeSec = t;
            }
        }
        rows.push({ question, choices, answerIndex, points, timeSec });
    });
    return { rows, issues, total: dataRows.length };
}
