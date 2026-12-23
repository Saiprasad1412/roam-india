import { app } from './app.js'
app.listen(Number(process.env.PORT || 4000), '127.0.0.1', () => console.log('Local API listening'))
