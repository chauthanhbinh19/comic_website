'use strict';
const DAY = 24 * 60 * 60 * 1000;
const addDays = (d, n) => new Date(new Date(d).getTime() + n * DAY);
const addMinutes = (d, n) => new Date(new Date(d).getTime() + n * 60 * 1000);
const startOfDay = d => { const x = new Date(d); x.setUTCHours(0, 0, 0, 0); return x; };
module.exports = { DAY, addDays, addMinutes, startOfDay };
