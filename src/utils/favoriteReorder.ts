/**
 * Reorders favorite map IDs by moving `sourceId` to the position of `targetId`
 * and shifting all cards in between by one slot (toward the front/left when
 * moving forward, or toward the back/right when moving earlier).
 * Dropping onto the last card places `sourceId` at the very end.
 */
export function reorderFavoriteIds(
  currentIds: string[],
  sourceId: string,
  targetId: string
): string[] {
  if (sourceId === targetId) return currentIds;
  const sourceIdx = currentIds.indexOf(sourceId);
  const targetIdx = currentIds.indexOf(targetId);
  if (sourceIdx === -1 || targetIdx === -1) return currentIds;

  const newIds = [...currentIds];
  const [removed] = newIds.splice(sourceIdx, 1);
  newIds.splice(targetIdx, 0, removed);
  return newIds;
}
