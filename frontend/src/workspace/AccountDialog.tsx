import { useState, type FormEvent } from 'react'
import { CircleUserRound } from 'lucide-react'
import { Modal } from './Modal'
import type { Identity } from './account'

export function AccountDialog({ account, signIn, signOut, close }: {
  account?: Identity
  signIn: (email: string, password: string, register: boolean, importLocal: boolean) => Promise<void>
  signOut: () => Promise<void>
  close: () => void
}) {
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      if (account) await signOut()
      else await signIn(String(fields.get('email')), String(fields.get('password')), register, fields.has('import'))
      close()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Account action failed.')
      setBusy(false)
    }
  }

  return <Modal title={account ? 'Workspace account' : register ? 'Create an account' : 'Sign in'} icon={CircleUserRound} close={close}>
    <form className="editor" onSubmit={submit}>
      <div className="bento-card modal-tile modal-fields">
        {account ? <p className="modal-account-email">{account.email}</p> : <>
          <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
          <label>Password<input name="password" type="password" required minLength={10} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} /></label>
          {register && <label className="check-label"><input type="checkbox" name="import" /> Copy this browser’s workspace into the account</label>}
          <button type="button" className="toggle-account" onClick={() => { setRegister(!register); setError('') }}>{register ? 'Already have an account? Sign in' : 'Create an account'}</button>
        </>}
      </div>
      {error && <p className="form-error modal-tile" role="alert">{error}</p>}
      <div className="modal-foot bento-card modal-tile">
        <button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button type="submit" className="button primary" disabled={busy}>{account ? 'Sign out' : register ? 'Register' : 'Sign in'}</button>
      </div>
    </form>
  </Modal>
}
