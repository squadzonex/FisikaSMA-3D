import * as THREE from 'three';

export type GradeLevel = 'X' | 'XI' | 'XII';

export interface ParamDefinition {
  key: string;
  label: string;
  type: 'slider' | 'select' | 'button';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  defaultValue: any;
  options?: { label: string; value: string | number }[];
  actionName?: string;
}

export interface TelemetryData {
  label: string;
  value: string | number;
  unit: string;
  highlight?: boolean;
}

export interface FormulaItem {
  name: string;
  formula: string;
  description: string;
}

export interface TheoryInfo {
  title: string;
  topic: string;
  concept: string;
  formulas: FormulaItem[];
  realWorldApplication: string;
}

export interface SimulationModule {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  grade: GradeLevel;
  category: string;
  description: string;
  init(scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer): void;
  update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any>;
  reset(params: Record<string, any>): void;
  triggerAction?(actionName: string, params: Record<string, any>): void;
  dispose(): void;
  getDefaultParams(): Record<string, any>;
  getParamDefinitions(): ParamDefinition[];
  getTheory(): TheoryInfo;
}
