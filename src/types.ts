/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Attribute {
  name: string;
  dataType: string;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
}

export interface FunctionalDependency {
  id: string;
  lhs: string[]; // Left-hand side attributes
  rhs: string[]; // Right-hand side attributes
}

export type RowValue = string | number | string[];

export interface TableRow {
  [attributeName: string]: RowValue;
}

export interface TableSchema {
  id: string;
  name: string;
  attributes: string[];
  primaryKey: string[];
  foreignKeys: {
    lhs: string[];
    referencedTableId: string;
    referencedKey: string[];
  }[];
}

export interface DatabaseState {
  tables: {
    schema: TableSchema;
    rows: TableRow[];
  }[];
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  themeColor: string; // Tailwind color class for highlighting
  unnormalizedAttributes: string[];
  // Generation parameter interfaces to spawn thousands of variations:
  generateData: (seedValue: number) => {
    unfRows: TableRow[];
    attributes: string[];
    fds: FunctionalDependency[];
    candidateKeys: string[][];
    oneNfDecomposition: {
      explanation: string;
      primaryKey: string[];
      rows: TableRow[];
    };
    twoNfDecomposition: {
      tables: {
        id: string;
        name: string;
        attributes: string[];
        primaryKey: string[];
        rows: TableRow[];
        explanation: string;
      }[];
    };
    threeNfDecomposition: {
      tables: {
        id: string;
        name: string;
        attributes: string[];
        primaryKey: string[];
        rows: TableRow[];
        explanation: string;
      }[];
    };
  };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  icon: string;
}

export interface UserStats {
  xp: number;
  exercisesCompleted: number;
  streak: number;
  lastActive: string | null;
  achievements: Achievement[];
}
