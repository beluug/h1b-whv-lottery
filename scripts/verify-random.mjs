import { H1B_OFFICIAL, H1B_SPLIT, WHV_YEARS, runTrials } from '../src/data.js'

const expected = {
  regular: [12.4, 23.3, 32.9, 41.2],
  masters: [25.7, 44.8, 59.0, 69.5],
  pooled: [15.29, 30.58, 45.87, 61.16],
  whvNeutral: [14.64, 11.86, 10.30, 9.37, 8.81],
}

function assertArray(label, actual, wanted) {
  if (actual.length !== wanted.length || actual.some((value, index) => value !== wanted[index])) {
    throw new Error(`${label} probability table changed: ${JSON.stringify(actual)}`)
  }
}

assertArray('H-1B regular', H1B_SPLIT.regular, expected.regular)
assertArray('H-1B masters', H1B_SPLIT.masters, expected.masters)
assertArray('H-1B pooled', H1B_OFFICIAL, expected.pooled)
assertArray('WHV neutral', WHV_YEARS.map((year) => year.neutral), expected.whvNeutral)

const trials = 150_000
const samples = [
  ...H1B_SPLIT.regular,
  ...H1B_SPLIT.masters,
  ...H1B_OFFICIAL,
  ...WHV_YEARS.map((year) => year.neutral),
]

for (const probability of samples) {
  const wins = runTrials(probability, trials)
  const observed = wins / trials * 100
  const difference = Math.abs(observed - probability)
  if (difference > 0.65) {
    throw new Error(`Randomness check failed at ${probability}%: observed ${observed.toFixed(3)}%`)
  }
}

console.log(`Probability tables verified; ${(samples.length * trials).toLocaleString()} secure-random trials passed.`)
