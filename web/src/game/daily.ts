import { validShift, type Shift } from './work';

export const coats = [
  { name: 'Sea glass', price: 0, dyes: [0x075263, 0x087783, 0x109697] },
  { name: 'Saffron', price: 45, dyes: [0xab5117, 0xef9922, 0xffc14b] },
  { name: 'Coral', price: 65, dyes: [0x8e2937, 0xd54339, 0xf97552] },
  { name: 'Midnight', price: 90, dyes: [0x131e39, 0x2a3964, 0x415787] },
];
export const passPrice = 45,
  villaPrice = 1500,
  bagLimit = 5;
export const meals = {
  bakery: { name: 'Lemon bun', price: 4, healing: 20 },
  pizza: { name: 'Pizza al taglio', price: 8, healing: 45 },
};
export type Meal = keyof typeof meals;
type Receipt = { label: string; amount: number };
export type Daily = {
  bank: number;
  jacket: number;
  wardrobe: number;
  bakery: number;
  pizza: number;
  pass: boolean;
  villa: boolean;
  completed: number;
  earnings: number;
  shift: Shift | null;
  ledger: Receipt[];
};
export const newDay = (): Daily => ({
  bank: 0,
  jacket: 0,
  wardrobe: 1,
  bakery: 0,
  pizza: 0,
  pass: false,
  villa: false,
  completed: 0,
  earnings: 0,
  shift: null,
  ledger: [],
});
const whole = (v: unknown, maximum = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= maximum;
function record(value: unknown, keys: string[]): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Reflect.ownKeys(value).length === keys.length &&
    keys.every((key) => Object.prototype.propertyIsEnumerable.call(value, key))
  );
}
const historyLimit = 18;
const fields = Object.keys(newDay());
export function validDaily(v: unknown): v is Daily {
  if (!record(v, fields)) return false;
  const { bank, jacket, wardrobe, bakery, pizza, pass, villa, completed, earnings, shift, ledger } = v;
  return (
    whole(bank) &&
    whole(jacket, coats.length - 1) &&
    whole(wardrobe, (1 << coats.length) - 1) &&
    !!(wardrobe & 1) &&
    !!(wardrobe & (1 << jacket)) &&
    whole(bakery, bagLimit) &&
    whole(pizza, bagLimit) &&
    bakery + pizza <= bagLimit &&
    typeof pass === 'boolean' &&
    typeof villa === 'boolean' &&
    whole(completed) &&
    whole(earnings) &&
    (shift === null || validShift(shift)) &&
    Array.isArray(ledger) &&
    ledger.length <= historyLimit &&
    Array.from(ledger).every(
      (e) =>
        record(e, ['label', 'amount']) &&
        typeof e.label === 'string' &&
        /^[\p{L}\d .,’:&·-]{1,64}$/u.test(e.label) &&
        typeof e.amount === 'number' &&
        Number.isSafeInteger(e.amount) &&
        e.amount !== 0,
    )
  );
}

type Account = { daily: Daily; money: number; health: number };
// All receipts show the change to cash, including bank transfers. The game
// takes a checkpoint only after all related inventory changes are complete.
export function post(a: Account, amount: number, label: string) {
  if (!Number.isSafeInteger(amount) || !whole(a.money + amount)) return false;
  if (!amount) return true;
  a.money += amount;
  a.daily.ledger.unshift({ label, amount });
  if (a.daily.ledger.length > historyLimit) a.daily.ledger.pop();
  return true;
}
export function transfer(a: Account, deposit: number) {
  const balance = a.daily.bank + deposit;
  if (!deposit || !whole(balance) || !post(a, -deposit, deposit > 0 ? 'Deposit' : 'Withdrawal')) return false;
  a.daily.bank = balance;
  return true;
}
export function buyMeal(a: Account, id: Meal) {
  const m = meals[id];
  if (a.daily.bakery + a.daily.pizza >= bagLimit || !post(a, -m.price, m.name)) return false;
  a.daily[id]++;
  return true;
}
export function eat(a: Account, id: Meal) {
  if (!a.daily[id] || a.health >= 100) return false;
  a.daily[id]--;
  a.health = Math.min(100, a.health + meals[id].healing);
  return true;
}
export function dress(a: Account, i: number, inShop = false) {
  if (!whole(i, coats.length - 1)) return false;
  const d = a.daily;
  if (!(d.wardrobe & (1 << i))) {
    if (!inShop || !post(a, -coats[i].price, coats[i].name + ' jacket')) return false;
    d.wardrobe |= 1 << i;
  }
  d.jacket = i;
  return true;
}
export function buyOnce(a: Account, kind: 'pass' | 'villa') {
  if (a.daily[kind]) return false;
  const pass = kind === 'pass';
  if (!post(a, pass ? -passPrice : -villaPrice, pass ? 'Porto Pass' : 'Villa Ginestra')) return false;
  a.daily[kind] = true;
  return true;
}
