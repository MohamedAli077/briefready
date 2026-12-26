export type Status = "Confirmed" | "Unclear" | "Missing";
export type Source = "original_request" | "client_clarification" | "user_added";
export type Category = "objective" | "deliverable" | "feature" | "constraint" | "date" | "responsibility" | "design" | "decision";

export interface Requirement {
  id: string;
  category: Category;
  text: string;
  status: Status;
  /** Exact quote from the client text. Absent for Missing items. */
  evidence?: string;
  start?: number;
  end?: number;
  why: string;
  source: Source;
  weightKey?: string;
  /** Set when the user decided this item. Holds the signature the item had before, to match it after a re-check. */
  manual?: string;
  /** Found by the AI, not by the built-in rules. */
  ai?: boolean;
  /** Set by the meaning check: the quote is real, but it may not say what this point claims. */
  doubt?: boolean;
  /** This point also answers the open decision in weightKey (see tidy.ts). */
  lent?: boolean;
}

export interface Question { id: string; text: string; priority: 1 | 2 | 3; reqId: string; impact?: "High" | "Medium" | "Low" }
export interface Analysis { reqs: Requirement[]; projectType: string; text: string; originalLength: number; injection: boolean }
