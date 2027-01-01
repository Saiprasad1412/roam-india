import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {LineIcon,type LineIconName} from './src/components/LineIcon'
test('common line icons share decorative semantics and consistent stroke/geometry',()=>{
 const names:LineIconName[]=['chevron-down','menu','close','heart','filters','search','arrow-right','arrow-left','grid','list']
 for(const name of names){
  const html=renderToStaticMarkup(createElement(LineIcon,{name,size:18}))
  assert.match(html,/aria-hidden="true"/)
  assert.match(html,/focusable="false"/)
  assert.match(html,/width="18" height="18"/)
  assert.match(html,/viewBox="0 0 24 24"/)
  assert.match(html,/stroke="currentColor" stroke-width="1.8"/)
  assert.match(html,/stroke-linecap="round" stroke-linejoin="round"/)
  assert.match(html,/<(?:path|rect|circle)\b/)
 }
})
