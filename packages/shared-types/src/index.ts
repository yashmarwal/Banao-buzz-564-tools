export type ToolEngineType =
  | 'calculator'
  | 'converter'
  | 'formatter'
  | 'crypto'
  | 'text-analysis'
  | 'canvas-graphics'
  | 'audio-synth'
  | 'hardware-probe'
  | 'devops-builder'
  | 'legal-template'
  | 'data-query'
  | '3d-spatial'
  | 'gis-geo'
  | 'interactive-sandbox'
  | 'custom'
  | string;

export interface ToolInputField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'file' | 'color' | 'slider' | string;
  defaultValue?: any;
  placeholder?: string;
  options?: { label: string; value: string | number }[];
  min?: number;
  max?: number;
  step?: number;
  description?: string;
}

export interface ToolItem {
  id: string;
  slug: string;
  title: string;
  name?: string;
  description: string;
  part: 1 | 2 | 3;
  category: string;
  categoryId: string;
  tags: string[];
  isOnline?: boolean;
  engineType: ToolEngineType;
  inputType?: string;
  defaultSampleInput?: any;
  parameters?: ToolInputField[];
  inputs: ToolInputField[];
  outputType: 'text' | 'code' | 'json' | 'table' | 'canvas' | 'audio' | 'download' | 'stats' | 'custom' | string;
  defaultInputs?: Record<string, any>;
  usageCount?: number;
  status?: 'ready' | 'hidden' | 'beta';
  statusReason?: string;
  hideCode?: 'NEEDS_PAID_API' | 'NEEDS_SERVER_SOFTWARE' | 'LICENSE_BLOCKED' | 'NEEDS_HARDWARE_UNAVAILABLE' | 'QUALITY_BELOW_BAR' | 'OUT_OF_SCOPE_DOMAIN' | string;
}

export interface ToolCategory {
  id: string;
  title: string;
  part: 1 | 2 | 3;
  description: string;
  iconName: string;
  toolCount: number;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  themePreference: 'dark' | 'light' | 'system';
  createdAt: string;
}

export interface FeatureUsageMetric {
  toolId: string;
  categoryId: string;
  usageCount: number;
  lastUsedAt: string;
}

export interface ToolExecutionResult {
  success: boolean;
  data?: any;
  error?: string;
  errorDetails?: ToolErrorDetails;
  executionTimeMs?: number;
  ephemeralNote?: string;
}

export type ToolExecutionStatus = 'idle' | 'validating' | 'executing' | 'success' | 'error';

export type ToolErrorCategory =
  | 'syntax'
  | 'bounds'
  | 'missing_input'
  | 'encoding'
  | 'runtime';

export interface ToolErrorDetails {
  code: string;
  title: string;
  message: string;
  suggestion: string;
  category: ToolErrorCategory;
  rawError?: string;
  sampleInputs?: Record<string, any>;
}

export interface ToolLifecycleState {
  status: ToolExecutionStatus;
  data?: any;
  error?: ToolErrorDetails;
  attemptedInputs?: Record<string, any>;
  executionTimeMs?: number;
  startedAt?: number;
  completedAt?: number;
  failedAt?: number;
}

export const TOTAL_TOOLS_COUNT = 584;

// Runtime stubs for Node module loading compatibility
export const ToolItem = undefined;
export const ToolCategory = undefined;
export const UserProfile = undefined;
export const FeatureUsageMetric = undefined;
export const ToolExecutionResult = undefined;
