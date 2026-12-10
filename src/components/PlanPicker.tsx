import type { Plan } from '@/db/types';
import { euro } from '@/lib/format';
import { OptionRow, SectionTitle } from './ui/bits';

export const CUSTOM_CHARGE = 'custom';

type Props = {
  plans: Plan[];
  value: string; // a plan id, or CUSTOM_CHARGE
  onChange: (id: string) => void;
  customLabel: string;
};

// "Είδος χρέωσης": the subscription plans with their prices, plus a custom amount
export default function PlanPicker({ plans, value, onChange, customLabel }: Props) {
  return (
    <>
      <SectionTitle>Είδος χρέωσης</SectionTitle>
      {plans.map((p) => (
        <OptionRow key={p.id} label={p.name} right={euro(p.price_cents)} selected={value === p.id} onPress={() => onChange(p.id)} />
      ))}
      <OptionRow label={customLabel} selected={value === CUSTOM_CHARGE} onPress={() => onChange(CUSTOM_CHARGE)} />
    </>
  );
}
