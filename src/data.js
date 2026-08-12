export const H1B_SPLIT = {
  regular: [12.4, 23.3, 32.9, 41.2],
  masters: [25.7, 44.8, 59.0, 69.5],
}

export const H1B_OFFICIAL = [15.29, 30.58, 45.87, 61.16]

export const WHV_YEARS = [
  { id: '2024-25', neutral: 14.64, stable: 14.64, growth: 14.64, kind: 'verified', registrations: 34161 },
  { id: '2025-26', neutral: 11.86, stable: 11.86, growth: 11.86, kind: 'fullCap', registrations: 42149 },
  { id: '2026-27', neutral: 10.30, stable: 11.86, growth: 9.61, kind: 'forecast', registrations: 48600 },
  { id: '2027-28', neutral: 9.37, stable: 11.86, growth: 7.79, kind: 'forecast', registrations: 53400 },
  { id: '2028-29', neutral: 8.81, stable: 11.86, growth: 6.32, kind: 'forecast', registrations: 56800 },
]

export function secureRandom() {
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(1)
    globalThis.crypto.getRandomValues(values)
    return values[0] / 4294967296
  }
  return Math.random()
}

export function runTrials(probability, count) {
  let wins = 0
  for (let i = 0; i < count; i += 1) {
    if (secureRandom() < probability / 100) wins += 1
  }
  return wins
}
