export type Operator = '=' | '!=' | '>' | '<' | '>=' | '<=';

export interface Column {
  name: string;
  type: string;
}

export interface Row {
  [key: string]: string;
}

export interface Relation {
  name: string;
  columns: Column[];
  primaryKey: string;
  rows: Row[];
}

export interface HorizontalCondition {
  column: string;
  operator: Operator;
  value: string;
}

export interface HorizontalFragment {
  id: string;
  name: string;
  condition: HorizontalCondition;
  rows: Row[];
}

export interface VerticalFragment {
  id: string;
  name: string;
  attributes: string[];
  rows: Row[];
}

export interface HybridStep {
  order: 'hv' | 'vh';
  horizontal: HorizontalFragment[];
  vertical: VerticalFragment[];
}

export interface Site {
  id: string;
  name: string;
}

export interface AllocationEntry {
  fragmentId: string;
  fragmentType: 'horizontal' | 'vertical' | 'hybrid';
  fragmentName: string;
  siteId: string;
}

export interface ReplicaEntry {
  fragmentId: string;
  fragmentType: 'horizontal' | 'vertical' | 'hybrid';
  fragmentName: string;
  primarySiteId: string;
  replicaSiteIds: string[];
}

export interface ProjectState {
  relation: Relation;
  fragmentationType: 'none' | 'horizontal' | 'vertical' | 'hybrid';
  horizontalFragments: HorizontalFragment[];
  verticalFragments: VerticalFragment[];
  hybridOrder: 'hv' | 'vh';
  hybridHorizontal: HorizontalFragment[];
  hybridVertical: VerticalFragment[];
  sites: Site[];
  allocations: AllocationEntry[];
  replicas: ReplicaEntry[];
}

export type TabId =
  | 'dashboard'
  | 'horizontal'
  | 'vertical'
  | 'hybrid'
  | 'allocation'
  | 'replication'
  | 'query'
  | 'visualize'
  | 'export';
