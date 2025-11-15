import express from 'express';
import cors from 'cors';

import dotenv from 'dotenv';
import helmet from 'helmet';
// import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth'
import { connectDB } from './config/db';
import queryRoutes from './routes/queries'
import taggingRoutes from './routes/autoTraggingRoutes'
import priorityRoutes from './routes/priority'
import { BackgroundService } from './services/backgroundService';
import analyticsRoutes from './routes/analytics';
import teamsRoutes from './routes/teams';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;


app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rate limiting
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, 
//   max: 100 
// });
// app.use(limiter);


connectDB()

const backgroundService = new BackgroundService();
backgroundService.start();

process.on('SIGINT', async () => {
  console.log('🛑 Shutting down gracefully...');
  backgroundService.stop();
  process.exit(0);
});


app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Query Management System API is running',
    timestamp: new Date().toISOString()
  });
});


app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});


app.use('/api/auth', authRoutes);
app.use('/api/queries',queryRoutes)
app.use('/api/tagging', taggingRoutes)
app.use('/api/priority', priorityRoutes); 
app.use('/api/analytics', analyticsRoutes);
app.use('/api/teams', teamsRoutes);



app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});