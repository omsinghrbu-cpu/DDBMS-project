import type { Relation, ProjectState, Site } from './types';

export const DEFAULT_RELATION: Relation = {
  name: 'STUDENT',
  columns: [
    { name: 'ID', type: 'int' },
    { name: 'Name', type: 'text' },
    { name: 'Department', type: 'text' },
    { name: 'Year', type: 'int' },
    { name: 'CGPA', type: 'float' },
  ],
  primaryKey: 'ID',
  rows: [
    { ID: '1', Name: 'S1', Department: 'IT', Year: '2', CGPA: '7.1' },
    { ID: '2', Name: 'S2', Department: 'IT', Year: '4', CGPA: '7.1' },
    { ID: '3', Name: 'S3', Department: 'CSE', Year: '3', CGPA: '8.5' },
    { ID: '4', Name: 'S4', Department: 'CSE', Year: '1', CGPA: '8.0' },
    { ID: '5', Name: 'S5', Department: 'ECE', Year: '2', CGPA: '7.8' },
    { ID: '6', Name: 'S6', Department: 'ECE', Year: '3', CGPA: '8.2' },
    { ID: '7', Name: 'S7', Department: 'IT', Year: '1', CGPA: '7.5' },
    { ID: '8', Name: 'S8', Department: 'CSE', Year: '4', CGPA: '9.0' },
  ],
};

export const DEFAULT_SITES: Site[] = [
  { id: 'site-1', name: 'Site 1' },
  { id: 'site-2', name: 'Site 2' },
  { id: 'site-3', name: 'Site 3' },
];

export function createDefaultProject(): ProjectState {
  return {
    relation: structuredClone(DEFAULT_RELATION),
    fragmentationType: 'none',
    horizontalFragments: [],
    verticalFragments: [],
    hybridOrder: 'hv',
    hybridHorizontal: [],
    hybridVertical: [],
    sites: structuredClone(DEFAULT_SITES),
    allocations: [],
    replicas: [],
  };
}

export const STORAGE_KEY = 'ddbms-fragmentation-lab-v1';
