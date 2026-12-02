import type { ConstructTreeState } from './constructTreeState'

export function updateOpenTagCount(
  state: ConstructTreeState,
  name: string,
  change: 1 | -1,
) {
  const count = (state.openTagCounts.get(name) ?? 0) + change

  if (count > 0) {
    state.openTagCounts.set(name, count)
  } else {
    state.openTagCounts.delete(name)
  }
}
