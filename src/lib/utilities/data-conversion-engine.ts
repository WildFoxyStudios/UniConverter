// UniConverter Universal Data Converter Engine (JSON, CSV, YAML)
// Created by Sandy Javier Echevarria Montenegro • Wildfoxy Studios

import YAML from 'yaml';

export type DataFormat = 'json' | 'csv' | 'yaml';

// Convert Array of Objects to CSV string
export function jsonToCsv(jsonData: unknown): string {
  let array: Record<string, unknown>[] = [];
  if (Array.isArray(jsonData)) {
    array = jsonData;
  } else if (typeof jsonData === 'object' && jsonData !== null) {
    array = [jsonData as Record<string, unknown>];
  } else {
    throw new Error('Input JSON must be an array of objects or an object to convert to CSV');
  }

  if (array.length === 0) return '';

  // Extract all unique keys across all items
  const headers = Array.from(
    new Set(
      array.flatMap((item) => (typeof item === 'object' && item !== null ? Object.keys(item) : []))
    )
  );

  const escapeCell = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    let str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      str = `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(escapeCell).join(',');
  const rowLines = array.map((row) =>
    headers.map((header) => escapeCell(row ? row[header] : '')).join(',')
  );

  return [headerLine, ...rowLines].join('\n');
}

// Convert CSV string to Array of Objects
export function csvToJson(csvString: string): unknown[] {
  const lines = csvString
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const parseCsvLine = (line: string): string[] => {
    const cells: string[] = [];
    let cur = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        cells.push(cur);
        cur = '';
      } else {
        cur += char;
      }
    }
    cells.push(cur);
    return cells;
  };

  const headers = parseCsvLine(lines[0]);
  const result: Record<string, unknown>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const obj: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      const val = cells[index] !== undefined ? cells[index] : '';
      // Parse numeric or boolean values automatically if applicable
      if (val === 'true') obj[header] = true;
      else if (val === 'false') obj[header] = false;
      else if (val !== '' && !isNaN(Number(val))) obj[header] = Number(val);
      else obj[header] = val;
    });
    result.push(obj);
  }

  return result;
}

export function convertData(
  input: string,
  fromFormat: DataFormat,
  toFormat: DataFormat
): string {
  if (fromFormat === toFormat) return input;

  // 1. Parse input into standard JavaScript object/array
  let parsed: unknown;
  try {
    if (fromFormat === 'json') {
      parsed = JSON.parse(input);
    } else if (fromFormat === 'csv') {
      parsed = csvToJson(input);
    } else if (fromFormat === 'yaml') {
      parsed = YAML.parse(input);
    }
  } catch (err) {
    throw new Error(`Failed to parse ${fromFormat.toUpperCase()}: ${(err as Error).message}`);
  }

  // 2. Format parsed object to target format
  try {
    if (toFormat === 'json') {
      return JSON.stringify(parsed, null, 2);
    } else if (toFormat === 'csv') {
      return jsonToCsv(parsed);
    } else if (toFormat === 'yaml') {
      return YAML.stringify(parsed);
    }
  } catch (err) {
    throw new Error(`Failed to convert to ${toFormat.toUpperCase()}: ${(err as Error).message}`);
  }

  return '';
}
