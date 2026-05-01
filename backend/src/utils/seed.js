// src/utils/seed.js
// Seed script: creates an admin user + sample tasks for demo
// Run: node src/utils/seed.js

require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('../config/database');

async function seed() {
  console.log('🌱 Seeding database...');

  // Clean up
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();

  // Admin user
  const adminPassword = await bcrypt.hash('Admin@1234', 12);
  const admin = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@taskflow.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  // Regular user
  const userPassword = await bcrypt.hash('User@1234', 12);
  const user = await prisma.user.create({
    data: {
      name: 'Premaarya',
      email: 'premaarya@taskflow.com',
      password: userPassword,
      role: 'USER',
    },
  });

  // Sample tasks
  await prisma.task.createMany({
    data: [
      { title: 'Set up CI/CD pipeline', description: 'Configure GitHub Actions for auto-deploy', status: 'IN_PROGRESS', priority: 'HIGH', userId: user.id },
      { title: 'Write API documentation', description: 'Document all endpoints with examples', status: 'TODO', priority: 'MEDIUM', userId: user.id },
      { title: 'Add Redis caching', description: 'Cache frequently accessed task lists', status: 'TODO', priority: 'LOW', userId: user.id },
      { title: 'Implement rate limiting', description: 'Done via express-rate-limit', status: 'DONE', priority: 'HIGH', userId: user.id },
      { title: 'Security audit', description: 'Review all endpoints for vulnerabilities', status: 'TODO', priority: 'HIGH', userId: admin.id },
    ],
  });

  console.log('✅ Seed complete!');
  console.log('👤 Admin: admin@taskflow.com / Admin@1234');
  console.log('👤 User:  premaarya@taskflow.com / User@1234');

  await prisma.$disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
