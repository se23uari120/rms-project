const { PrismaClient } = require('@prisma/client');
const argon2 = require('argon2');

const prisma = new PrismaClient();

async function check() {
  const email = 'admin@rms.com';
  const password = 'Admin@1234';
  
  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user) {
    console.log('❌ User not found in database.');
    return;
  }
  
  console.log('✅ User found in database.');
  console.log('Hash in DB:', user.passwordHash);
  
  try {
    const valid = await argon2.verify(user.passwordHash, password);
    console.log('Verification result:', valid ? '✅ VALID' : '❌ INVALID');
    
    if (!valid) {
      console.log('Regenerating hash...');
      const newHash = await argon2.hash(password);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash }
      });
      console.log('✅ New hash generated and saved to DB.');
      
      const retry = await argon2.verify(newHash, password);
      console.log('New verification result:', retry ? '✅ VALID' : '❌ INVALID');
    }
  } catch (err) {
    console.error('❌ Error during verification:', err);
  } finally {
    await prisma.$disconnect();
  }
}

check();
