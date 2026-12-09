import { Alert, Button, FieldError, Form, Input, InputGroup, Label, TextField } from '@heroui/react'
import { motion } from 'framer-motion'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/context'
import BrandMark from '../components/BrandMark'
import { PendingButton } from '../components/ui'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await login(email.trim(), password)
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (err) {
      setError(err.errors?.email?.[0] || err.errors?.password?.[0] || err.message)
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative hidden items-center justify-center overflow-hidden bg-espresso p-12 lg:flex" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgb(176_141_87/0.35),transparent_55%),radial-gradient(circle_at_80%_90%,rgb(176_141_87/0.18),transparent_50%)]" />
        <motion.div
          className="relative max-w-sm"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <span className="text-gold-light">
            <BrandMark size={56} />
          </span>
          <p className="mt-6 text-4xl leading-tight font-semibold tracking-tight text-[#f3e9da]">Business Portal</p>
          <p className="mt-3 text-lg text-[#cbbba5]">One login for all your businesses.</p>
        </motion.div>
      </aside>

      <section className="flex items-center justify-center px-4 py-10 sm:px-6">
        <motion.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut', delay: 0.1 }}
        >
          <div className="mb-8 text-center lg:text-left">
            <span className="mb-4 inline-flex text-gold lg:hidden">
              <BrandMark size={44} />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Sign in</h1>
            <p className="mt-1.5 text-sm text-muted">Enter your email and password to continue.</p>
          </div>

          {error && (
            <Alert status="danger" className="mb-5">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{error}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          <Form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <TextField isRequired name="email" type="email" value={email} onChange={setEmail} autoFocus>
              <Label>Email</Label>
              <Input placeholder="you@example.com" autoComplete="username" inputMode="email" />
              <FieldError />
            </TextField>

            <TextField isRequired name="password" value={password} onChange={setPassword}>
              <Label>Password</Label>
              <InputGroup>
                <InputGroup.Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Your password"
                  autoComplete="current-password"
                />
                <InputGroup.Suffix className="pe-0">
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onPress={() => setShowPassword((visible) => !visible)}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </Button>
                </InputGroup.Suffix>
              </InputGroup>
              <FieldError />
            </TextField>

            <PendingButton type="submit" size="lg" fullWidth isPending={submitting} className="mt-1">
              {submitting ? 'Signing in…' : 'Sign in'}
            </PendingButton>
          </Form>
        </motion.div>
      </section>
    </main>
  )
}
