const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#0891b2'];
const ADJECTIVES = ['Quick', 'Bright', 'Calm', 'Sharp', 'Bold', 'Neat'];
const ANIMALS = ['Fox', 'Otter', 'Hawk', 'Panda', 'Lynx', 'Koala'];

function pick<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export type LocalUser = { id: string; name: string; color: string };

const KEY = 'syncdoc_user';

export function getLocalUser(): LocalUser {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as LocalUser;
    } catch {
      // ignore
    }
  }
  const user = {
    id: crypto.randomUUID(),
    name: `${pick(ADJECTIVES)} ${pick(ANIMALS)}`,
    color: pick(COLORS),
  };
  localStorage.setItem(KEY, JSON.stringify(user));
  return user;
}
