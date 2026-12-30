/** Where a block is used, and why it may have no effect right now. */
export const SLOTS = [
  { id: 'road', label: 'Road', off: () => '' },
  { id: 'mixb', label: 'Road mix-in', off: (S) => (S.mix ? '' : 'off') },
  { id: 'mixc', label: 'Second mix-in', off: (S) => (S.mix2 ? '' : 'off') },
  { id: 'kerb', label: 'Kerb', off: (S) => (S.k ? '' : 'off') },
  { id: 'stripe', label: 'Kerb stripe', off: (S) => (S.st && S.k ? '' : 'off') },
  { id: 'line', label: 'Centre line', off: (S) => (S.ln && S.w > 2 ? '' : 'off') },
  { id: 'base', label: 'Foundation', off: (S) => (S.base ? '' : 'off') },
  { id: 'free', label: 'Free block', off: () => '' },
]
