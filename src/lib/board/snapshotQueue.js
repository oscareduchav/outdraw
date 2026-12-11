/** Coalesce streaming frames, but never skip a completed board between turns. */
export function enqueueSnapshot(queue, snapshot) {
  if (!snapshot.final && queue.length && !queue.at(-1).final) queue.pop()
  queue.push(snapshot)
}
