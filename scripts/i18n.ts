import { generateI18n } from '../plugins/i18n.ts'

// Runs before `tsc -b`: the typecheck needs `src/i18n/dict.generated.ts`, which
// is derived from content/frontend/*.yaml. It also writes the nginx language
// maps the Docker image copies next to nginx.conf. An invalid strings file
// stops the build here, with every problem listed.
try {
  generateI18n(process.cwd(), { nginx: true })
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}
