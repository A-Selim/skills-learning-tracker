export type GoalType = 'weekly' | 'total';

export interface Goal {
  readonly type: GoalType;
  readonly targetHours: number;
}

export interface Skill {
  readonly id: string;
  readonly name: string;
  readonly color: string; // hex, chosen from SKILL_COLORS
  readonly goal: Goal | null;
  readonly createdAt: string; // ISO timestamp
}

export type SkillInput = Omit<Skill, 'id' | 'createdAt'>;

export interface SkillColorOption {
  readonly name: string;
  readonly hex: string;
}

// Used as accents only (dots, ring strokes, left borders), never as text on the page
// background — so each hex is checked against the 3:1 non-text contrast threshold
// against both --color-bg-primary values, not the 4.5:1 text threshold.
export const SKILL_COLORS: readonly SkillColorOption[] = [
  { name: 'Emerald', hex: '#059669' }, // Spanish, in the sample data
  { name: 'Violet', hex: '#8B5CF6' }, // Guitar
  { name: 'Blue', hex: '#3178C6' }, // TypeScript
  { name: 'Red', hex: '#EF4444' }, // Cooking
  { name: 'Orange', hex: '#EA580C' }, // AI Engineering
  { name: 'Pink', hex: '#EC4899' }, // UI Design
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Amber', hex: '#D97706' },
];
