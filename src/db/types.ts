// The shape of each table row. Money is always in cents (integer).

export type Member = {
  id: number;
  name: string;
  member_no: string | null;
  phone: string | null;
  email: string | null;
  active: number; // 1 = active, 0 = deactivated
  created_at: string;
};

export type MemberWithBalance = {
  id: number;
  name: string;
  member_no: string | null;
  phone: string | null;
  email: string | null;
  active: number;
  balance_cents: number; // > 0 owes, < 0 credit
};

export type TransactionType = 'charge' | 'payment';

export type Transaction = {
  id: number;
  member_id: number;
  type: TransactionType;
  amount_cents: number;
  date: string; // YYYY-MM-DD
  description: string | null;
  receipt_no: number | null; // payments only
  created_by: number | null; // admin who entered it
  plan_id: string | null; // subscription plan, if it was a plan charge
  batch_id: string | null; // same value for all charges of one bulk charge
  cancelled: number; // 1 = cancelled (does not count in the balance)
  cancel_reason: string | null;
  cancelled_at: string | null;
};

export type Plan = {
  id: string;
  name: string;
  months: number;
  price_cents: number;
  sort: number;
};

export type Admin = {
  id: number;
  username: string;
  password_hash: string;
  salt: string;
  default_password: number; // 1 while the public demo password is still in use
  created_at: string;
};

export type SettingRow = { key: string; value: string };
