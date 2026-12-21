#!/usr/bin/env node
import prompts from 'prompts'
import { execSync } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const TARGETS = [
  {
    title: 'Patch only',
    value: 'patch',
    description: '1.2.3 → 1.2.4 (sécurisé)',
  },
  {
    title: 'Versions mineures',
    value: 'minor',
    description: '1.2.3 → 1.3.0 (modéré)',
  },
  {
    title: 'Toutes les versions',
    value: 'latest',
    description: '1.2.3 → 2.0.0 (agressif)',
  },
]

async function main() {
  console.log('🔧 Gestionnaire de mise à jour des dépendances\n')

  try {
    const target = (
      await prompts({
        type: 'select',
        name: 'target',
        message: 'Which type of update do you want to do ?',
        choices: TARGETS,
        hint: 'Use the arrows to navigate, Enter to validate',
      })
    ).target

    if (!target) {
      console.log('❌ No target selected. Stopping.')
      process.exit(1)
    }

    const targetInfo = TARGETS.find((t) => t.value === target)

    console.log(`\n🚀 Update configuration :`)
    console.log(`   🎯 Target: ${targetInfo.title}`)
    console.log('')

    console.log('🔄 Launching npm-check-updates...\n')

    const command = `npx npm-check-updates --target ${target} --interactive --packageFile "package.json"`

    execSync(command, {
      stdio: 'inherit',
      cwd: join(__dirname, '..'),
    })

    console.log('\n✅ Update completed !')
    console.log('\n👋 Goodbye !')
  } catch (error) {
    console.error('\n❌ Error during update :', error.message)
    process.exit(1)
  }
}

process.on('SIGINT', () => {
  console.log('\n\n❌ Operation cancelled by the user.')
  process.exit(0)
})

process.on('SIGTERM', () => {
  console.log('\n\n❌ Operation interrupted.')
  process.exit(0)
})

if (import.meta.url === `file://${process.argv[1]}`) {
  main()
}
