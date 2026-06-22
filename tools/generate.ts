import fs from 'node:fs';
import path from 'node:path';

export type GeneratorKind = 'page' | 'flow' | 'spec';

function names(input: string): { className: string; fileName: string } {
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(input)) {
    throw new Error('Names may contain only letters and numbers and must start with a letter');
  }
  const words = input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/\s+/)
    .filter(Boolean);
  const className = words.map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join('');
  return { className, fileName: words.map((word) => word.toLowerCase()).join('-') };
}

function template(kind: GeneratorKind, input: string): { directory: string; suffix: string; source: string } {
  const { className, fileName } = names(input);
  if (kind === 'page') {
    return {
      directory: 'pages',
      suffix: `${fileName}.page.ts`,
      source: `import type { Page } from '@playwright/test';\n\nimport { BasePage } from '../framework/pages/base.page';\n\nexport class ${className}Page extends BasePage {\n  constructor(page: Page) {\n    super(page);\n  }\n}\n`,
    };
  }
  if (kind === 'flow') {
    return {
      directory: 'flows',
      suffix: `${fileName}.flow.ts`,
      source: `import type { Page } from '@playwright/test';\n\nexport class ${className}Flow {\n  constructor(private readonly page: Page) {}\n}\n`,
    };
  }
  return {
    directory: 'tests',
    suffix: `${fileName}.spec.ts`,
    source: `import { expect, test } from '../framework/fixtures/test';\n\ntest('${fileName}', async ({ page }) => {\n  await expect(page).toHaveURL(/./);\n});\n`,
  };
}

export function generate(kind: GeneratorKind, input: string, cwd = process.cwd()): string {
  const output = template(kind, input);
  const directory = path.join(cwd, output.directory);
  const filePath = path.join(directory, output.suffix);
  fs.mkdirSync(directory, { recursive: true });
  try {
    fs.writeFileSync(filePath, output.source, { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new Error(`Generated file already exists: ${filePath}`);
    }
    throw error;
  }
  return filePath;
}

if (require.main === module) {
  const kind = process.argv[2] as GeneratorKind;
  const name = process.argv[3];
  if (!['page', 'flow', 'spec'].includes(kind) || !name) {
    console.error('Usage: tsx tools/generate.ts <page|flow|spec> <Name>');
    process.exitCode = 1;
  } else {
    try {
      console.log(generate(kind, name));
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  }
}
