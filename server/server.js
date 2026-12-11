import 'dotenv/config';
import { createApiApp } from './app.js';

const PORT = Number(process.env.PORT || 3001);
const app = createApiApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`THE TIDE Express API listening on http://0.0.0.0:${PORT}`);
});
