/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FunctionalDependency } from '../types';

// Helper to check if array A contains all elements of array B
export function containsAll(a: string[], b: string[]): boolean {
  const setA = new Set(a);
  return b.every(val => setA.has(val));
}

// Helper to check if two string arrays contain the same exact elements (irrespective of order)
export function areSetsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return containsAll(a, b);
}

// Computes the attribute closure X+ under a set of Functional Dependencies
export function getAttributeClosure(lhs: string[], fds: FunctionalDependency[]): string[] {
  let closure = [...lhs];
  let changed = true;

  while (changed) {
    changed = false;
    for (const fd of fds) {
      if (containsAll(closure, fd.lhs)) {
        // If LHS is in closure, add all elements of RHS that aren't already in closure
        const toAdd = fd.rhs.filter(attr => !closure.includes(attr));
        if (toAdd.length > 0) {
          closure.push(...toAdd);
          changed = true;
        }
      }
    }
  }

  // Deduplicate and return
  return Array.from(new Set(closure));
}

// Generates all subsets of an array, sorted by size (ascending)
export function getSubsets(arr: string[]): string[][] {
  const result: string[][] = [[]];
  for (const element of arr) {
    const len = result.length;
    for (let i = 0; i < len; i++) {
      result.push([...result[i], element]);
    }
  }
  // Sort by size so we find minimal subsets (candidate keys) first
  return result.sort((a, b) => a.length - b.length);
}

// Finds all candidate keys for a set of attributes and FDs
export function getCandidateKeys(attributes: string[], fds: FunctionalDependency[]): string[][] {
  if (attributes.length === 0) return [];
  
  const allSubsets = getSubsets(attributes);
  const superkeys: string[][] = [];
  
  // 1. Find all subsets that closure to all attributes (superkeys)
  for (const subset of allSubsets) {
    if (subset.length === 0) continue;
    const closure = getAttributeClosure(subset, fds);
    if (containsAll(closure, attributes)) {
      superkeys.push(subset);
    }
  }

  // 2. Filter superkeys to keep only the minimal ones (candidate keys)
  const candidateKeys: string[][] = [];
  for (const superkey of superkeys) {
    let isMinimal = true;
    for (const ck of candidateKeys) {
      if (containsAll(superkey, ck)) {
        isMinimal = false;
        break;
      }
    }
    if (isMinimal) {
      candidateKeys.push(superkey);
    }
  }

  return candidateKeys;
}

// Utility to find if an attribute is "prime" (i.e. belongs to ANY candidate key)
export function isPrimeAttribute(attribute: string, candidateKeys: string[][]): boolean {
  return candidateKeys.some(key => key.includes(attribute));
}

// Interface for NF Check Results
interface NFVerification {
  is1NF: boolean;
  is2NF: boolean;
  is3NF: boolean;
  violations1NF: string[];
  violations2NF: string[];
  violations3NF: string[];
  explanation1NF: string[];
  explanation2NF: string[];
  explanation3NF: string[];
}

// Analyzes the current normal form of a schema
export function analyzeNormalForm(
  attributes: string[],
  fds: FunctionalDependency[],
  isMultiValuedPresent: boolean, // If the data contains multi-valued fields, it's UNF
  customPrimaryKey?: string[]
): NFVerification {
  const result: NFVerification = {
    is1NF: false,
    is2NF: false,
    is3NF: false,
    violations1NF: [],
    violations2NF: [],
    violations3NF: [],
    explanation1NF: [],
    explanation2NF: [],
    explanation3NF: []
  };

  // 1. Checked 1NF
  if (isMultiValuedPresent) {
    result.violations1NF.push("Non-atomic attributes detected (repeating groups or comma-separated lists inside cells).");
    result.explanation1NF.push("To satisfy First Normal Form (1NF), all attributes must contain only atomic (indivisible) values. There must be no repeating groups or nested arrays.");
  } else {
    result.is1NF = true;
  }

  if (attributes.length === 0) return result;

  // Compute candidate keys
  const candidateKeys = getCandidateKeys(attributes, fds);
  const primaryKey = customPrimaryKey || (candidateKeys.length > 0 ? candidateKeys[0] : []);
  
  if (primaryKey.length === 0) {
    result.violations1NF.push("No primary key defined.");
    result.explanation1NF.push("A primary key is required to uniquely identify each row in 1NF.");
    result.is1NF = false;
    return result;
  }

  // Define prime attributes
  const primeAttributesSet = new Set<string>();
  candidateKeys.forEach(key => key.forEach(attr => primeAttributesSet.add(attr)));
  const nonPrimeAttributes = attributes.filter(attr => !primeAttributesSet.has(attr));

  // 2. Check 2NF
  // 2NF violation: A non-prime attribute is partially dependent on a composite candidate key.
  // Partial dependency means X -> A, where X is a proper subset of some Candidate Key K.
  if (result.is1NF) {
    let hasPartialDependency = false;
    
    // For each non-prime attribute 'A'
    for (const a of nonPrimeAttributes) {
      // For each candidate key 'K'
      for (const k of candidateKeys) {
        // If K is composite (length > 1), check for partial dependencies
        if (k.length > 1) {
          // Check all proper, non-empty subsets of K
          const subsetsOfK = getSubsets(k).filter(sub => sub.length > 0 && sub.length < k.length);
          for (const sub of subsetsOfK) {
            const subClosure = getAttributeClosure(sub, fds);
            // If the proper subset's closure contains A, then there's a partial dependency!
            if (subClosure.includes(a)) {
              hasPartialDependency = true;
              const violStr = `${sub.join(', ')} → ${a}`;
              result.violations2NF.push(violStr);
              result.explanation2NF.push(
                `Partial Dependency Detected: '${a}' (non-prime attribute) depends on {${sub.join(', ')}}, which is only a proper subset of the candidate key {${k.join(', ')}}.`
              );
            }
          }
        }
      }
    }

    if (!hasPartialDependency) {
      result.is2NF = true;
    }
  }

  // 3. Check 3NF
  // 3NF Violation: There is a transitive dependency.
  // A transitive dependency occurs if we have is2NF and there is a dependency X -> A where:
  // - X is not a superkey
  // - A is a non-prime attribute not in X
  if (result.is2NF) {
    let hasTransitiveDependency = false;

    // Check all non-trivial FDs: X -> Y
    for (const fd of fds) {
      const xClosure = getAttributeClosure(fd.lhs, fds);
      const isXSuperkey = containsAll(xClosure, attributes);

      if (!isXSuperkey) {
        // For each attribute 'a' in RHS that is not in LHS
        for (const a of fd.rhs) {
          if (!fd.lhs.includes(a)) {
            // Check if 'a' is non-prime
            if (!primeAttributesSet.has(a)) {
              hasTransitiveDependency = true;
              const violStr = `${fd.lhs.join(', ')} → ${a}`;
              result.violations3NF.push(violStr);
              result.explanation3NF.push(
                `Transitive Dependency Detected: {${fd.lhs.join(', ')}} functionally determines '${a}', but {${fd.lhs.join(', ')}} is NOT a superkey (this is an indirect dependency where Key → LHS → RHS).`
              );
            }
          }
        }
      }
    }

    if (!hasTransitiveDependency) {
      result.is3NF = true;
    }
  }

  return result;
}

// Generates step-by-step automatic decomposition to 3NF! (Very useful for sandbox)
export interface DecomposedTable {
  id: string;
  name: string;
  attributes: string[];
  primaryKey: string[];
  fds: FunctionalDependency[];
  reason: string;
}

export function autoDecompose(attributes: string[], fds: FunctionalDependency[]): {
  unf: string[];
  oneNF: DecomposedTable;
  twoNF: DecomposedTable[];
  threeNF: DecomposedTable[];
} {
  const candidateKeys = getCandidateKeys(attributes, fds);
  const primaryKey = candidateKeys.length > 0 ? candidateKeys[0] : [attributes[0]];

  // 1NF is the flat table containing all attributes, with composite primary key
  const oneNF: DecomposedTable = {
    id: "table_1nf",
    name: "Main_Atomic_Table",
    attributes: [...attributes],
    primaryKey: [...primaryKey],
    fds: [...fds],
    reason: "Contains atomic values for all rows and defines the primary key."
  };

  // Determine key segments and dependencies for 2NF
  // For each proper subset of candidate keys, see if they determine any attributes.
  // If they do, separate them!
  const primeSet = new Set<string>();
  candidateKeys.forEach(key => key.forEach(attr => primeSet.add(attr)));
  const nonPrimes = attributes.filter(attr => !primeSet.has(attr));

  // Trace partial dependencies
  const partialGroups: { [keyJoined: string]: { subKey: string[], attrs: Set<string>, fds: FunctionalDependency[] } } = {};
  const remaining1NfAttrs = new Set(attributes);

  for (const k of candidateKeys) {
    if (k.length > 1) {
      const subsets = getSubsets(k).filter(sub => sub.length > 0 && sub.length < k.length);
      for (const sub of subsets) {
        const subClosure = getAttributeClosure(sub, fds);
        const determinedNonPrimes = subClosure.filter(attr => nonPrimes.includes(attr) && !sub.includes(attr));
        
        if (determinedNonPrimes.length > 0) {
          const keyJoined = sub.slice().sort().join(",");
          if (!partialGroups[keyJoined]) {
            partialGroups[keyJoined] = {
              subKey: sub,
              attrs: new Set(sub),
              fds: []
            };
          }
          determinedNonPrimes.forEach(attr => {
            partialGroups[keyJoined].attrs.add(attr);
            remaining1NfAttrs.delete(attr); // Removed from the parent table
          });
        }
      }
    }
  }

  // Formulate 2NF Tables
  const twoNFTables: DecomposedTable[] = [];
  
  // 1. Create separate tables for partial dependencies
  Object.entries(partialGroups).forEach(([keyJoined, group], idx) => {
    const tableAttrs = Array.from(group.attrs);
    
    // Filter FDs relative to this table
    const tableFds = fds.filter(fd => 
      containsAll(tableAttrs, fd.lhs) && containsAll(tableAttrs, fd.rhs)
    );

    twoNFTables.push({
      id: `table_2nf_partial_${idx}`,
      name: `Partial_Dependency_Table_${idx + 1}`,
      attributes: tableAttrs,
      primaryKey: group.subKey,
      fds: tableFds,
      reason: `Resolves partial dependency on Composite Key {${group.subKey.join(', ')}}.`
    });
  });

  // 2. Create the main/residual table in 2NF containing remaining attributes
  const residualAttrs = Array.from(remaining1NfAttrs);
  const main2NfFds = fds.filter(fd => 
    containsAll(residualAttrs, fd.lhs) && containsAll(residualAttrs, fd.rhs)
  );
  
  twoNFTables.push({
    id: "table_2nf_main",
    name: "Main_Entity_Table_2NF",
    attributes: residualAttrs,
    primaryKey: [...primaryKey].filter(attr => residualAttrs.includes(attr)),
    fds: main2NfFds,
    reason: "Contains residual attributes that have no partial dependencies on keys."
  });

  // Now, decompose the 2NF tables further into 3NF if transitive dependencies exist.
  // A transitive dependency: X -> Y -> Z, where Y is not a superkey and Z is nonprime
  const threeNFTables: DecomposedTable[] = [];
  let tIdx = 1;

  for (const t2nf of twoNFTables) {
    const activeAttrs = [...t2nf.attributes];
    const activeFds = [...t2nf.fds];
    const activeCks = getCandidateKeys(activeAttrs, activeFds);
    const activePrimeSet = new Set<string>();
    activeCks.forEach(key => key.forEach(attr => activePrimeSet.add(attr)));

    // Look for transitive FDs inside this table
    const transitiveFds: FunctionalDependency[] = [];
    const elementsToExtract = new Set<string>();
    const extractGroups: { [lhsJoined: string]: { lhs: string[], rhsAttrs: Set<string> } } = {};

    for (const fd of activeFds) {
      // Check if LHS is not a superkey of this local 2ND table
      const closure = getAttributeClosure(fd.lhs, activeFds);
      const isSuper = containsAll(closure, activeAttrs);
      
      if (!isSuper) {
        // LHS determines some attributes. Are they non-primes?
        const nonPrimeRhs = fd.rhs.filter(attr => !activePrimeSet.has(attr) && !fd.lhs.includes(attr));
        if (nonPrimeRhs.length > 0) {
          const lhsJoined = fd.lhs.slice().sort().join(",");
          if (!extractGroups[lhsJoined]) {
            extractGroups[lhsJoined] = { lhs: fd.lhs, rhsAttrs: new Set() };
          }
          nonPrimeRhs.forEach(attr => {
            extractGroups[lhsJoined].rhsAttrs.add(attr);
            elementsToExtract.add(attr);
          });
        }
      }
    }

    if (elementsToExtract.size > 0) {
      // Decompose!
      // Create tables for the extracted transitive relationships
      Object.entries(extractGroups).forEach(([lhsKeys, group]) => {
        const transTableAttrs = [...group.lhs, ...Array.from(group.rhsAttrs)];
        const transFds = activeFds.filter(fd => 
          containsAll(transTableAttrs, fd.lhs) && containsAll(transTableAttrs, fd.rhs)
        );

        threeNFTables.push({
          id: `table_3nf_trans_${tIdx++}`,
          name: `Transitive_Lookup_Table_${tIdx}`,
          attributes: transTableAttrs,
          primaryKey: group.lhs,
          fds: transFds,
          reason: `Resolves transitive dependency: {${group.lhs.join(', ')}} → {${Array.from(group.rhsAttrs).join(', ')}}.`
        });
      });

      // Maintain residual table for this t2nf
      const remainingAttrs = activeAttrs.filter(attr => !elementsToExtract.has(attr));
      const remainingFds = activeFds.filter(fd => 
        containsAll(remainingAttrs, fd.lhs) && containsAll(remainingAttrs, fd.rhs)
      );

      threeNFTables.push({
        id: `table_3nf_residual_${tIdx++}`,
        name: `${t2nf.name.replace("_2NF", "")}_3NF`,
        attributes: remainingAttrs,
        primaryKey: t2nf.primaryKey.filter(attr => remainingAttrs.includes(attr)),
        fds: remainingFds,
        reason: `Contains variables left after extracting transitive relationships from ${t2nf.name}.`
      });
    } else {
      // Table is already in 3NF, just port it as is
      threeNFTables.push({
        id: `table_3nf_passthrough_${tIdx++}`,
        name: `${t2nf.name.replace("_2NF", "")}_3NF`,
        attributes: activeAttrs,
        primaryKey: t2nf.primaryKey,
        fds: activeFds,
        reason: `Carried over from 2NF since it has no transitive dependencies.`
      });
    }
  }

  return {
    unf: [...attributes],
    oneNF,
    twoNF: twoNFTables,
    threeNF: threeNFTables
  };
}
