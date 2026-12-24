import { createHmac, timingSafeEqual } from 'node:crypto'

export function gateway(env:Record<string,string|undefined>,send:typeof fetch=fetch) {
  const {RAZORPAY_MODE:mode,RAZORPAY_KEY_ID:key,RAZORPAY_KEY_SECRET:secret,RAZORPAY_WEBHOOK_SECRET:hook} = env
  if (mode!=='test' || !key || !/^rzp_test_[a-zA-Z0-9]{8,40}$/.test(key) ||
    !secret || !hook || secret===hook || [secret,hook].some(s=>s.length<16 || /\s|rzp_live_/i.test(s))) return
  const auth = 'Basic '+Buffer.from(key+':'+secret).toString('base64')
  async function request(path:string,body?:object) {
    const response = await send('https://api.razorpay.com/v1/'+path,{
      method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(6000),
      headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify(body)
    })
    if (!response.ok) throw Error('Test gateway unavailable')
    return response.json()
  }
  function valid(data:string|Buffer,signature:unknown,k:string) {
    return typeof signature==='string' && /^[a-f0-9]{64}$/.test(signature) &&
      timingSafeEqual(createHmac('sha256',k).update(data).digest(),Buffer.from(signature,'hex'))
  }
  return {
    key,
    async order(receipt:string,amount:number):Promise<string> {
      if (!Number.isSafeInteger(amount) || amount<100) throw Error('Invalid amount')
      const o = await request('orders',{amount,currency:'INR',receipt})
      if (typeof o.id!=='string' || !/^order_[A-Za-z0-9]{1,64}$/.test(o.id) || o.amount!==amount ||
        o.currency!=='INR' || o.receipt!==receipt || o.status!=='created') throw Error('Unknown order')
      return o.id
    },
    signed:(order:string,payment:string,sig:unknown)=>valid(order+'|'+payment,sig,secret),
    event(raw:Buffer,sig:unknown) {
      if (!Buffer.isBuffer(raw) || !valid(raw,sig,hook)) return
      try {
        const e = JSON.parse(raw.toString())
        if (typeof e?.event!=='string') return
        if (e.event!=='payment.captured') return null
        const p = e.payload.payment.entity
        if (typeof p.id==='string' && /^pay_[A-Za-z0-9]{1,64}$/.test(p.id) && typeof p.order_id==='string' && /^order_[A-Za-z0-9]{1,64}$/.test(p.order_id))
          return {order:p.order_id,payment:p.id}
      } catch { return }
    },
    async captured(order:string,payment:string,expected?:number) {
      if (!/^pay_[A-Za-z0-9]{1,64}$/.test(payment)) return
      const p = await request('payments/'+payment)
      if (p.id===payment && p.order_id===order && p.status==='captured' && p.captured===true &&
          p.currency==='INR' && Number.isSafeInteger(p.amount) && p.amount>0 &&
          (expected===undefined || expected===p.amount)) return p.amount as number
    }
  }
}
