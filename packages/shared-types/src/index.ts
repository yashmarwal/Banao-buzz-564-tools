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
  | 'custom';

export interface ToolInputField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'file' | 'color' | 'slider';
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
  description: string;
  part: 1 | 2 | 3;
  category: string;
  categoryId: string;
  tags: string[];
  isOnline?: boolean;
  engineType: ToolEngineType;
  inputs: ToolInputField[];
  outputType: 'text' | 'code' | 'json' | 'table' | 'canvas' | 'audio' | 'download' | 'stats' | 'custom';
  defaultInputs?: Record<string, any>;
  usageCount?: number;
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

export type ToolLifecycleState =
  | { status: 'idle' }
  | { status: 'validating'; startedAt: number }
  | { status: 'executing'; startedAt: number; progress?: number }
  | { status: 'success'; data: any; executionTimeMs: number; completedAt: number }
  | { status: 'error'; error: ToolErrorDetails; attemptedInputs?: Record<string, any>; failedAt: number };

export type FileDropStatus = 'idle' | 'hovering' | 'inspecting' | 'ready' | 'rejected';

export interface FileDropState {
  status: FileDropStatus;
  fileName?: string;
  fileSize?: number;
  detectedType?: string;
  rejectionReason?: string;
  preview?: string;
}
