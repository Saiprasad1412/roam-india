import type { PoolClient } from 'pg'
import type { SavedPackage } from '../../../../contracts/catalog.js'

export function change(input:unknown) {
  if (!input || typeof input !== 'object' || Object.keys(input).length !== 2) return
  const {slug,saved} = input as Record<string,unknown>
  if (typeof saved !== 'boolean' || typeof slug !== 'string' || slug.length>80 ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return
  return {slug,saved}
}

// Called inside the transaction that locks and authorizes the current user.
export async function wishlist(db:PoolClient, userId:string, read:boolean, body:unknown) {
  await db.query("SELECT set_config('travel.customer_id',$1,true)",[userId])
  if (!read) {
    const update = change(body)
    if (!update) return {status:400}
    const {slug,saved} = update
    const args = [userId,slug]
    const result = saved
      ? await db.query(`INSERT INTO customer_wishlist(user_id,package_slug)
          SELECT $1,slug FROM public_catalog WHERE slug=$2 ON CONFLICT DO NOTHING`,args)
      : await db.query('DELETE FROM customer_wishlist WHERE user_id=$1 AND package_slug=$2',args)
    if (result.rowCount) {
      await db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)',
        [userId,saved ? 'wishlist_added' : 'wishlist_removed'])
    } else if (saved && !(await db.query('SELECT 1 FROM public_catalog WHERE slug=$1',[slug])).rowCount) {
      return {status:404}
    }
  }
  const {rows} = await db.query< Omit<SavedPackage,'saved_at'> & {saved_at:Date} >(
    `SELECT c.slug,c.title,c.region,c.price,c.days,c.pickup,c.price_range,w.saved_at
     FROM customer_wishlist w JOIN public_catalog c ON c.slug=w.package_slug
     WHERE w.user_id=$1 ORDER BY w.saved_at DESC,c.slug`,[userId])
  return {status:200,items:rows.map(row => ({...row,saved_at:row.saved_at.toISOString()}))}
}

