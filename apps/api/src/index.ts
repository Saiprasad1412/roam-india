import 'dotenv/config';
import express from 'express';
const app = express(); app.disable('x-powered-by'); app.use(express.json({limit:'32kb'}));
app.get('/health', (_req,res) => res.json({status:'ok',mode:'phase-one-demo'}));
app.listen(Number(process.env.PORT ?? 4000), '127.0.0.1', () => console.log('Development API health route running locally.'));
