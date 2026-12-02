import { name, version } from '../package.json'

/**
 * Package metadata exposed to parser consumers.
 */
export const meta = {
  /**
   * Package name used to identify the parser.
   */
  name,
  /**
   * Package version reported to ESLint.
   */
  version,
}
