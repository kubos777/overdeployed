import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Authenticator, translations } from '@aws-amplify/ui-react'
import { I18n } from 'aws-amplify/utils'
import { isAmplifyConfigured } from '../data/amplify-init'
import { gameAudio } from '../game/audio'
import { PixelIcon } from './PixelIcons'
import { SpaceBackdropCanvas } from './SpaceBackdropCanvas'

I18n.putVocabularies(translations)
I18n.putVocabulariesForLanguage('es', {
  'Sign In': 'Iniciar sesión',
  'Create Account': 'Crear cuenta',
  'Sign in': '¡DESPEGAR! ▶',
  'Create account': 'CREAR PILOTO ▶',
  'Confirm': 'VERIFICAR CÓDIGO ▶',
  'Forgot your password?': '¿Olvidaste tu contraseña?',
  'Back to Sign In': 'Volver a iniciar sesión',
  'Resend Code': 'Reenviar código',
  'Send code': 'ENVIAR CÓDIGO ▶',
  'Submit': 'CONFIRMAR ▶',
})
I18n.setLanguage('es')

const AUTH_FORM_FIELDS = {
  signIn: {
    username: {
      label: 'Correo electrónico del piloto',
      placeholder: 'piloto@overdeployed.dev',
    },
    password: {
      label: 'Contraseña',
      placeholder: 'Ingresa tu contraseña',
    },
  },
  signUp: {
    email: {
      label: 'Correo electrónico del piloto',
      placeholder: 'piloto@overdeployed.dev',
      order: 1,
    },
    password: {
      label: 'Crea tu contraseña',
      placeholder: 'Mín. 8 caracteres (mayús., núm. y símbolo)',
      order: 2,
    },
    confirm_password: {
      label: 'Confirmar contraseña',
      placeholder: 'Repite tu contraseña',
      order: 3,
    },
  },
  confirmSignUp: {
    confirmation_code: {
      label: 'Código de lanzamiento (6 dígitos)',
      placeholder: 'Ej. 882673',
    },
  },
  forgotPassword: {
    username: {
      label: 'Correo electrónico registrado',
      placeholder: 'piloto@overdeployed.dev',
    },
  },
  confirmResetPassword: {
    confirmation_code: {
      label: 'Código de recuperación (6 dígitos)',
      placeholder: 'Ej. 882673',
    },
    password: {
      label: 'Nueva contraseña',
      placeholder: 'Mín. 8 caracteres (mayús., núm. y símbolo)',
    },
    confirm_password: {
      label: 'Confirmar nueva contraseña',
      placeholder: 'Repite tu nueva contraseña',
    },
  },
}

const AuthSpacePortal = React.memo(function AuthSpacePortal(): React.ReactPortal | null {
  const [audioOn, setAudioOn] = useState(gameAudio.isTitleAmbienceEnabled())

  useEffect(() => {
    const unlock = () => {
      gameAudio.startTitleAmbience()
      setAudioOn(gameAudio.isTitleAmbienceEnabled())
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      gameAudio.stopTitleAmbience()
    }
  }, [])

  if (typeof document === 'undefined') return null

  return createPortal(
    <>
      <SpaceBackdropCanvas />
      <button
        type="button"
        className="retro-btn"
        aria-label={audioOn ? 'Desactivar audio espacial' : 'Activar audio espacial'}
        style={{
          position: 'fixed',
          top: 'max(12px, env(safe-area-inset-top, 0px))',
          right: 'max(14px, env(safe-area-inset-right, 0px))',
          zIndex: 25,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          borderColor: audioOn ? 'var(--mint)' : 'var(--border-plum)',
        }}
        onClick={() => setAudioOn(gameAudio.toggleTitleAmbience())}
      >
        <PixelIcon name={audioOn ? 'music' : 'mute'} size={16} />
        <span>{audioOn ? 'Audio Espacial ON' : 'Audio Espacial OFF'}</span>
      </button>
    </>,
    document.body,
  )
})

function AuthHeader(): React.ReactElement {
  return (
    <div className="auth-card-header">
      <AuthSpacePortal />
      <div className="auth-hazard-strip" />
      <div className="auth-header-inner">
        <div className="auth-brand-row">
          <div className="emblem-medallion" title="AWS × Cody · Overdeployed">
            <img
              src="/aws-x-cody.png"
              alt="AWS x Cody"
              width={74}
              height={74}
              className="pixelated"
              style={{ display: 'block', borderRadius: 8 }}
            />
          </div>
          <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
            <div
              className="arcade-font"
              style={{ fontSize: 9, color: '#38bdf8', letterSpacing: 1.2, marginBottom: 5 }}
            >
              AWS × CODY · ESTACIÓN ORBITAL
            </div>
            <h1 className="arcade-font auth-title">OVERDEPLOYED</h1>
            <div className="auth-subtitle-pill">
              <span className="arcade-font">MISIÓN ORBITAL AWS</span>
            </div>
          </div>
        </div>

        <div className="auth-highlights-strip">
          <span>
            <PixelIcon name="rocket" size={13} /> 10 Sectores
          </span>
          <span>
            <PixelIcon name="squad" size={13} /> Modo Co-op
          </span>
          <span>
            <PixelIcon name="trophy" size={13} /> Leaderboard
          </span>
        </div>
      </div>
    </div>
  )
}

function AuthConfirmHeader(): React.ReactElement {
  return (
    <div className="auth-confirm-terminal">
      <div style={{ color: 'var(--mint)', fontWeight: 700, marginBottom: 4 }}>
        &gt; TRANSMISIÓN ENVIADA · REVISA TU CORREO
      </div>
      <div>
        Te enviamos tu <strong style={{ color: 'var(--gold)' }}>código de lanzamiento</strong> de 6 dígitos para
        autorizar el despegue rumbo a la Luna.
      </div>
    </div>
  )
}

function AuthFooter(): React.ReactElement {
  return (
    <div className="auth-card-footer">
      <div className="auth-footer-copy">
        Hackatón CódigoFacilito × AWS · El aprendizaje en conjunto siempre es mejor
      </div>
      <div className="auth-hazard-strip auth-hazard-strip--bottom" />
    </div>
  )
}

const AUTH_COMPONENTS = {
  Header: AuthHeader,
  Footer: AuthFooter,
  ConfirmSignUp: {
    Header: AuthConfirmHeader,
  },
}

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
    <div className="auth-gate-shell">
      <Authenticator
        loginMechanisms={['email']}
        signUpAttributes={['email']}
        formFields={AUTH_FORM_FIELDS}
        components={AUTH_COMPONENTS}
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
