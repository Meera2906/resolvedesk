import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import tickets from './routes/tickets.js';
import { errorHandler, notFoundRoute } from './middleware/errors.js';

export const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', methods: ['GET', 'POST', 'PATCH', 'DELETE'] }));
app.use(express.json({ limit: '32kb' }));
app.use('/api/tickets', tickets);
app.use(notFoundRoute);
app.use(errorHandler);
