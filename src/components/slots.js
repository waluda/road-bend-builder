const off = (on) => (on ? '' : 'off')
const plain = ['bend', 'paint', 'city']

/** Where a block is used, in which modes (all if left out), and why it may have no effect right now. */
export const SLOTS = [
  { id: 'road', label: 'Road', off: () => '' },
  { id: 'mixb', label: 'Road mix-in', off: (S) => off(S.mix) },
  { id: 'mixc', label: 'Second mix-in', off: (S) => off(S.mix2) },
  { id: 'kerb', label: 'Kerb', modes: plain, off: (S) => off(S.k) },
  { id: 'stripe', label: 'Kerb stripe', modes: plain, off: (S) => off(S.st && S.k) },
  { id: 'line', label: 'Lines', off: (S) => off(S.mode === 'highway' || (S.ln && S.w > 2)) },
  { id: 'cline', label: 'Middle line', modes: ['highway'], off: (S) => off(!S.one && !S.med) },
  { id: 'shoulder', label: 'Shoulder', modes: ['highway'], off: (S) => off(S.shd || S.wall || S.ramps) },
  { id: 'median', label: 'Central strip', modes: ['highway'], off: (S) => off(!S.one && S.med) },
  { id: 'wall', label: 'Barrier', modes: ['highway'], off: (S) => off(S.wall || (S.mb && S.med && !S.one)) },
  {
    id: 'base',
    label: 'Foundation and pillars',
    off: (S) => off(S.base || (S.mode === 'highway' && S.elev)),
  },
  { id: 'free', label: 'Free block', modes: ['paint'], off: () => '' },
]
