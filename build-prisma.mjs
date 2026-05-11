// Build script to compile generated Prisma client TypeScript to JavaScript
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.join(__dirname, 'node_modules', '.prisma', 'client');

console.log('Compiling Prisma client TypeScript files...');

try {
  // Check if the client directory has .ts files
  const files = fs.readdirSync(clientDir);
  const tsFiles = files.filter(f => f.endsWith('.ts'));
  
  if (tsFiles.length === 0) {
    console.log('No TypeScript files found, client might already be compiled.');
    process.exit(0);
  }

  // Use tsc to compile
  const tscPath = path.join(__dirname, 'node_modules', '.bin', 'tsc');
  
  // Create a minimal tsconfig for compiling the Prisma client
  const tsconfigPath = path.join(clientDir, 'tsconfig.json');
  const tsconfig = {
    compilerOptions: {
      target: 'ES2020',
      module: 'commonjs',
      lib: ['ES2020'],
      declaration: true,
      outDir: '.',
      rootDir: '.',
      strict: false,
      esModuleInterop: true,
      skipLibCheck: true,
      forceConsistentCasingInFileNames: true,
    },
    include: ['*.ts'],
  };
  
  fs.writeFileSync(tsconfigPath, JSON.stringify(tsconfig, null, 2));
  
  // Compile the files
  execSync(`npx tsc --project "${tsconfigPath}"`, { stdio: 'inherit', cwd: clientDir });
  
  console.log('Compilation complete!');
  
} catch (error) {
  console.error('Error compiling Prisma client:', error.message);
  process.exit(1);
}
