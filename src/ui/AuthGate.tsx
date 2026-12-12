import React from 'react'
import { Authenticator, translations } from '@aws-amplify/ui-react'
import { I18n } from 'aws-amplify/utils'
import { isAmplifyConfigured } from '../data/amplify-init'

I18n.putVocabularies(translations)
I18n.setLanguage('es')

interface AuthGateProps {
  children: (props: { userId: string; signOut: () => void }) => React.ReactElement
}

export function AuthGate({ children }: AuthGateProps): React.ReactElement {
  const amplifyActive = isAmplifyConfigured()

  if (!amplifyActive) {
    return children({
      userId: 'local-player',
      signOut: () => {
        window.location.reload()
      },
    })
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <Authenticator
        loginMechanisms={['email']}
        signUpAttributes={['email']}
        components={{
          Header() {
            return (
              <div style={{ textAlign: 'center', padding: '16px 8px 8px' }}>
                <h1 className="arcade-font" style={{ margin: 0, fontSize: 18, color: 'var(--amber)' }}>
                  🚀 OVERDEPLOYED
                </h1>
                <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--ink-muted)' }}>
                  Inicia sesión o regístrate con tu correo para lanzar tu arquitectura a la Luna y competir en el leaderboard.
                </p>
              </div>
            )
          },
        }}
      >
        {({ signOut, user }) =>
          children({
            userId: user?.userId ?? 'unknown',
            signOut: () => signOut?.(),
          })
        }
      </Authenticator>
    </div>
  )
}
