import test from 'node:test'
import assert from 'node:assert/strict'
import {upcomingHolidayWindows,holidayDate,holidaySource} from './src/features/holidayWindows'
import {parsePackageSearch} from './src/features/packageSearch'
test('holiday suggestions use bounded upcoming windows, actual date/duration filters and source',()=>{
 const now=Date.parse('2027-01-01T08:00:00+05:30'),rows=upcomingHolidayWindows(now)
 assert.equal(rows.length,3);assert.equal(rows[0].days,4);assert.equal(rows[0].leave,1);assert.equal(rows[1].days,3);assert.equal(rows[1].leave,0)
 for(const row of rows){const q=new URL(row.href,'https://example.invalid').searchParams,parsed=parsePackageSearch(q,now);assert.equal(parsed.criteria.date,row.start);assert.equal(parsed.criteria.days,String(row.days));assert.ok(row.start<=row.holiday&&row.end>=row.holiday)}
 assert.equal(upcomingHolidayWindows(Date.parse('2027-01-24T10:00:00+05:30'))[0].name,'Good Friday');assert.equal(upcomingHolidayWindows(Date.parse('2028-01-01')).length,0)
 assert.ok(holidaySource.startsWith('https://www.pib.gov.in/'));assert.match(holidayDate('2027-01-26','en'),/26 Jan 2027/);assert.match(holidayDate('2027-01-26','te'),/2027/)
})
