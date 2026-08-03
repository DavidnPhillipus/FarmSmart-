/**
 * Create or promote an admin user.
 * Usage:
 *   node scripts/create-admin.js
 *   node scripts/create-admin.js admin@farmsmart.com "Admin Pass123" "Platform Admin"
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2] || process.env.ADMIN_EMAIL || 'admin@farmsmart.com';
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || 'Admin@12345';
  const name = process.argv[4] || process.env.ADMIN_NAME || 'FarmSmart Admin';

  const hashed = bcrypt.hashSync(password, 10);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    const user = await prisma.user.update({
      where: { email },
      data: { role: 'ADMIN', password: hashed, name },
    });
    console.log(JSON.stringify({ action: 'updated', id: user.id, email: user.email, role: user.role }, null, 2));
  } else {
    const user = await prisma.user.create({
      data: { email, password: hashed, name, role: 'ADMIN' },
    });
    console.log(JSON.stringify({ action: 'created', id: user.id, email: user.email, role: user.role }, null, 2));
  }

  console.log(`Login with: ${email} / ${password}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
