import { AppError } from '../../../shared/errors/AppError.js'
import type { ImageGenerationProvider, GenerateParams, GenerateResult } from './provider.interface.js'

// TODO: Replace this stub once the Nano Banana 2 API endpoint, authentication
// method, and request format are confirmed by the user. Only this file needs
// updating — no changes to routes, controller, or service are required.
export class NanaBananaProvider implements ImageGenerationProvider {
  async generate(_params: GenerateParams): Promise<GenerateResult> {
    throw new AppError(
      'Nano Banana 2 provider is not yet configured. Please contact the administrator.',
      422,
      'PROVIDER_NOT_CONFIGURED',
    )
  }
}
