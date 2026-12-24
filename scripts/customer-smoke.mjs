import assert from 'node:assert/strict'

// Anonymous HTML only. No cookies, script execution, redirects or form submissions.
const routes = '/ /destinations /destinations/araku /packages /packages/lake-cruise /services /services/araku-hotels /hotels /restaurants /transport /guides /planner /emi /login /register /account /account/security /wishlist /customize /trips /holds /checkout /bookings /payments /reviews /notifications /support /become-partner'.split(' ')
for (const path of routes) {
  const res = await fetch('http://127.0.0.1:3100'+path,{redirect:'manual',signal:AbortSignal.timeout(30000)})
  assert.equal(res.status,200,path)
  const html = await res.text()
  assert.match(html,/<main\b/,path)
  if (path==='/') {
    for (const href of ['/','/destinations','/packages','/services','/planner','/#guide','/account'])
      assert.ok(html.includes('href="'+href+'"'),href)
    assert.match(html,/aria-expanded="false" aria-controls="navigation"/)
    assert.ok(html.includes('id="guide"'))
  }
  if (path==='/login') assert.ok(html.includes('Password reset is disabled'))
  console.log('OK',path)
}
