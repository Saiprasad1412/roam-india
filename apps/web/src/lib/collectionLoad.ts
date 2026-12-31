export type CollectionState<T> =
  | {status:'loading'|'redirecting'|'unavailable'}
  | {status:'ready',rows:T[]}

/**
 * Only a successful array response may produce the empty or populated state.
 * Expired sessions must never be presented as a successful empty collection.
 */
export async function readCollection<T>(response:Response):Promise<CollectionState<T>> {
  if (response.status===401) return {status:'redirecting'}
  if (!response.ok) return {status:'unavailable'}
  try {
    const rows:unknown = await response.json()
    return Array.isArray(rows)?{status:'ready',rows:rows as T[]}:{status:'unavailable'}
  } catch {
    return {status:'unavailable'}
  }
}
