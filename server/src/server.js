import { app } from './app.js';
import { prisma } from './services/prisma.js';

const port = Number(process.env.PORT) || 4000;
const server = app.listen(port, (error) => {
  if (error) throw error;
  console.log(`ResolveDesk API on http://localhost:${port}`);
});

function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
