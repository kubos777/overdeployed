import { describe, expect, it } from 'vitest'
import { VERIFICATION_EMAIL_SUBJECT, buildVerificationEmailBody } from './verification-email'

const COGNITO_PLACEHOLDER = '{####}'

describe('verification email (Cognito)', () => {
  it('incluye el placeholder de código exactamente una vez', () => {
    const body = buildVerificationEmailBody(COGNITO_PLACEHOLDER)
    expect(body.split(COGNITO_PLACEHOLDER).length - 1).toBe(1)
  })

  it('respeta los límites de Cognito (cuerpo <= 20,000 y asunto <= 140)', () => {
    expect(buildVerificationEmailBody(COGNITO_PLACEHOLDER).length).toBeLessThanOrEqual(20_000)
    expect(VERIFICATION_EMAIL_SUBJECT.length).toBeLessThanOrEqual(140)
  })

  it('usa la marca Overdeployed y texto en español', () => {
    const body = buildVerificationEmailBody('123456')
    expect(body).toContain('OVERDEPLOYED')
    expect(body).toContain('código de lanzamiento')
    expect(body).toContain('123456')
  })
})
