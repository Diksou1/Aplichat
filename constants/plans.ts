export interface PlanOption {
  name: string;
  price: number;
}

export const PRECISIÓN_IA_PLANS: PlanOption[] = [
  { name: 'Básico', price: 0 },
  { name: 'Standard', price: 49 },
  { name: 'Pro', price: 99 },
];

export const STORAGE_PLANS: PlanOption[] = [
  { name: 'Startup', price: 0 },
  { name: 'Business', price: 29 },
  { name: 'Enterprise', price: 79 },
];
