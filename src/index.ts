import express from 'express';
import { config } from './config';
import resizeRouter from './routes/resize';

const app = express();

app.use(resizeRouter);

app.listen(config.port, () => {
  console.log(`[imageserver] Listening on port ${config.port}`);
});

export default app;
