export const STAGES = ["measured", "cutting", "trial", "alteration", "ready", "delivered"] as const;
export type Stage = (typeof STAGES)[number];

export type Unit = "in" | "cm";

/** A value plus the exact words it came from, so nothing is invented. */
export interface Sourced<T> {
  value: T;
  spoken: string;
}

export interface Measurement {
  key: string; // canonical key from the glossary, e.g. "chest"
  value: number;
  unit: Unit;
  spoken: string;
}

export type ChangeKind = "correction" | "trial_change" | "stage";

export interface Change {
  id: string;
  at: string; // ISO timestamp
  kind: ChangeKind;
  field: string; // measurement key, "stage", "trialDate", ...
  old: number | string | null;
  new: number | string | null;
  spoken: string;
}

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  phone?: string;
  garment: string;
  measurements: Measurement[];
  notes: string[];
  trialDate?: string; // YYYY-MM-DD
  deliveryDate?: string;
  advance?: number;
  stage: Stage;
  changes: Change[];
  transcript: string;
}

export type IssueKind =
  | "missing_garment"
  | "no_measurements"
  | "out_of_range"
  | "name_unsure"
  | "date_unclear"
  | "date_check"
  | "duplicate_measurement";

export interface Issue {
  kind: IssueKind;
  field?: string;
  message: string;
}

/** What the extractor proposes before the tailor confirms. */
export interface DraftCard {
  customerName?: Sourced<string>;
  phone?: Sourced<string>;
  garment?: Sourced<string>;
  measurements: Measurement[];
  notes: string[];
  trialDate?: Sourced<string>;
  deliveryDate?: Sourced<string>;
  advance?: Sourced<number>;
  issues: Issue[];
  transcript: string;
}
