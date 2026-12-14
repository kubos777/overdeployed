import { defineAuth } from '@aws-amplify/backend'
import { VERIFICATION_EMAIL_SUBJECT, buildVerificationEmailBody } from './verification-email'

export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: 'CODE',
      verificationEmailSubject: VERIFICATION_EMAIL_SUBJECT,
      verificationEmailBody: (createCode) => buildVerificationEmailBody(createCode()),
    },
  },
})
