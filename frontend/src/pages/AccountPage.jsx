import { Alert, Button, Card, Description, FieldError, Form, Input, InputGroup, Label, TextField } from '@heroui/react'
import { Eye, EyeOff, KeyRound, Save } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/context'
import { CardTitle, PageHeader, PendingButton } from '../components/ui'
import { api } from '../lib/api'
import { useApiMutation } from '../lib/queries'
import { toast } from '../lib/toast'

export default function AccountPage() {
  return (
    <>
      <PageHeader title="My account" description="Your name, the email you log in with, and your password." />
      <div className="grid grid-cols-1 items-start gap-4 page-lg:grid-cols-2">
        <PasswordCard />
        <DetailsCard />
      </div>
    </>
  )
}

/* ---------------------------- */
/* Change password              */
/* ---------------------------- */

function PasswordCard() {
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  // A new form after each change, so the browser forgets what was typed.
  const [formKey, setFormKey] = useState(0)

  const save = useApiMutation((body) => api('/user/password', { method: 'PUT', body }), { invalidates: [] })

  function handleSubmit(event) {
    event.preventDefault()
    save.mutate(
      { current_password: current, password, password_confirmation: again },
      {
        onSuccess: () => {
          toast.success('Password changed. Use the new password next time you log in.')
          setCurrent('')
          setPassword('')
          setAgain('')
          setFormKey((key) => key + 1)
          save.reset()
        },
        onError: (err) => !Object.keys(err.errors ?? {}).length && toast.danger(err.message),
      },
    )
  }

  return (
    <Card>
      <Card.Header>
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <KeyRound className="size-5 text-accent" aria-hidden="true" />
          Change password
        </CardTitle>
        <Card.Description>Any other phone or computer that is logged in will be logged out.</Card.Description>
      </Card.Header>
      <Card.Content>
        <Form key={formKey} onSubmit={handleSubmit} validationErrors={save.error?.errors} className="flex flex-col gap-5">
          <PasswordField
            label="Current password"
            name="current_password"
            value={current}
            onChange={setCurrent}
            autoComplete="current-password"
          />
          <PasswordField
            label="New password"
            name="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            description="At least 8 letters or numbers. A short sentence is easy to remember and hard to guess."
          />
          <PasswordField
            label="Type the new password again"
            name="password_confirmation"
            value={again}
            onChange={setAgain}
            autoComplete="new-password"
          />
          <PendingButton
            type="submit"
            size="lg"
            isPending={save.isPending}
            icon={<KeyRound className="size-5" aria-hidden="true" />}
            className="page-sm:self-start"
          >
            Change password
          </PendingButton>
        </Form>
      </Card.Content>
    </Card>
  )
}

/** Password box with a "Show" button, so older users can check what they typed. */
function PasswordField({ label, name, value, onChange, autoComplete, description, isRequired = true }) {
  const [visible, setVisible] = useState(false)

  return (
    <TextField name={name} value={value} onChange={onChange} isRequired={isRequired}>
      <Label>{label}</Label>
      <InputGroup>
        <InputGroup.Input type={visible ? 'text' : 'password'} autoComplete={autoComplete} maxLength={100} />
        <InputGroup.Suffix className="pe-1">
          <Button
            size="sm"
            variant="ghost"
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            onPress={() => setVisible((shown) => !shown)}
            className="h-9 px-3"
          >
            {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            {visible ? 'Hide' : 'Show'}
          </Button>
        </InputGroup.Suffix>
      </InputGroup>
      {description && <Description>{description}</Description>}
      <FieldError />
    </TextField>
  )
}

/* ---------------------------- */
/* Name and email               */
/* ---------------------------- */

function DetailsCard() {
  const { user, updateUser } = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [password, setPassword] = useState('')

  const emailChanges = email.trim().toLowerCase() !== user.email.toLowerCase()
  const save = useApiMutation((body) => api('/user', { method: 'PUT', body }), { invalidates: [] })

  function handleSubmit(event) {
    event.preventDefault()
    save.mutate(
      { name: name.trim(), email: email.trim(), current_password: emailChanges ? password : null },
      {
        onSuccess: (changed) => {
          updateUser(changed)
          setName(changed.name)
          setEmail(changed.email)
          setPassword('')
          toast.success(emailChanges ? `Saved. Log in with ${changed.email} from now on.` : 'Your details are saved')
        },
        onError: (err) => !Object.keys(err.errors ?? {}).length && toast.danger(err.message),
      },
    )
  }

  return (
    <Card>
      <Card.Header>
        <CardTitle className="text-base font-semibold">Your details</CardTitle>
        <Card.Description>Your name is shown at the bottom of the menu.</Card.Description>
      </Card.Header>
      <Card.Content>
        <Form onSubmit={handleSubmit} validationErrors={save.error?.errors} className="flex flex-col gap-5">
          <TextField name="name" value={name} onChange={setName} isRequired>
            <Label>Name</Label>
            <Input autoComplete="name" />
            <FieldError />
          </TextField>
          <TextField name="email" type="email" value={email} onChange={setEmail} isRequired>
            <Label>Email you log in with</Label>
            <Input autoComplete="username" inputMode="email" />
            <FieldError />
          </TextField>

          {emailChanges && (
            <>
              <Alert status="warning">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>You are changing the email you log in with</Alert.Title>
                  <Alert.Description>Next time, log in with the new email. Type your current password to confirm.</Alert.Description>
                </Alert.Content>
              </Alert>
              <PasswordField
                label="Current password"
                name="current_password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
              />
            </>
          )}

          <PendingButton
            type="submit"
            size="lg"
            variant="secondary"
            isPending={save.isPending}
            icon={<Save className="size-5" aria-hidden="true" />}
            className="page-sm:self-start"
          >
            Save details
          </PendingButton>
        </Form>
      </Card.Content>
    </Card>
  )
}
