import { Card, Description, FieldError, Form, Input, Label, TextField } from '@heroui/react'
import { Save } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ImagePicker from '../../components/ImagePicker'
import { CardTitle, ErrorState, FormActions, LinkButton, LoadingState, PageHeader, PendingButton } from '../../components/ui'
import { api } from '../../lib/api'
import { formatCnic } from '../../lib/format'
import { shrinkImage } from '../../lib/image'
import { useApiMutation, usePerson } from '../../lib/queries'
import { toast } from '../../lib/toast'

const IMAGE_FIELDS = [
  // Shown at most a few hundred pixels wide, so 640px is plenty and keeps lists light.
  { key: 'photo', label: 'Photo', hint: 'Face photo', shape: 'square', maxSide: 640 },
  { key: 'cnic_front', label: 'CNIC front', hint: 'Front side of the card', shape: 'card', maxSide: 1600 },
  { key: 'cnic_back', label: 'CNIC back', hint: 'Back side of the card', shape: 'card', maxSide: 1600 },
]

const noImageChanges = { photo: {}, cnic_front: {}, cnic_back: {} }

export default function PersonFormPage() {
  const { id } = useParams()

  if (!id) return <PersonForm />
  return <EditPerson id={id} />
}

function EditPerson({ id }) {
  const { data, isPending, error, refetch } = usePerson(id)

  if (isPending) return <LoadingState />
  if (error) return <ErrorState error={error} onRetry={refetch} />
  return <PersonForm person={data} />
}

function PersonForm({ person }) {
  const navigate = useNavigate()
  const isEdit = Boolean(person)

  const [name, setName] = useState(person?.name ?? '')
  const [phone, setPhone] = useState(person?.phone ?? '')
  const [cnic, setCnic] = useState(person?.cnic ?? '')
  // Per image: { file } for a new photo, { removed: true } to delete the saved one.
  const [images, setImages] = useState(noImageChanges)

  const save = useApiMutation((formData) =>
    api(isEdit ? `/people/${person.id}` : '/people', { method: 'POST', body: formData }),
  )
  const errors = save.error?.errors ?? {}

  async function pickImage(field, file) {
    const small = await shrinkImage(file, { maxSide: field.maxSide })
    setImages((current) => ({ ...current, [field.key]: { file: small } }))
  }

  function removeImage(field) {
    setImages((current) => ({ ...current, [field.key]: { removed: true } }))
  }

  function handleSubmit(event) {
    event.preventDefault()

    const formData = new FormData()
    if (isEdit) formData.append('_method', 'PUT') // files need POST; Laravel reads this as PUT
    formData.append('name', name.trim())
    formData.append('phone', phone.trim())
    formData.append('cnic', cnic.trim())
    for (const field of IMAGE_FIELDS) {
      const change = images[field.key]
      if (change.file) formData.append(field.key, change.file)
      else if (change.removed) formData.append(`remove_${field.key}`, '1')
    }

    save.mutate(formData, {
      onSuccess: ({ data }) => {
        toast.success(isEdit ? 'Person updated' : 'Person added')
        navigate(`/people/${data.id}`, { replace: true })
      },
      onError: (err) => {
        if (!Object.keys(err.errors ?? {}).length) toast.danger(err.message)
      },
    })
  }

  const backTo = isEdit ? `/people/${person.id}` : '/people'

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit person' : 'Add person'}
        description={isEdit ? person.name : 'Only the name is required. Everything else can be added later.'}
        back={{ to: backTo, label: isEdit ? 'Back to person' : 'People' }}
      />

      {/* Uses the whole width of the page, like the property form. */}
      <Form onSubmit={handleSubmit} validationErrors={errors} className="flex flex-col gap-5">
        <Card>
          <Card.Header>
            <CardTitle className="text-base font-semibold">Details</CardTitle>
          </Card.Header>
          <Card.Content>
            <div className="grid grid-cols-1 gap-6 page-sm:grid-cols-2 page-lg:grid-cols-3">
              <TextField
                name="name"
                value={name}
                onChange={setName}
                isRequired
                autoFocus={!isEdit}
                className="page-sm:col-span-2 page-lg:col-span-1"
              >
                <Label>Full name</Label>
                <Input placeholder="e.g. Ahmed Raza" autoComplete="off" />
                <FieldError />
              </TextField>

              <TextField name="phone" type="tel" value={phone} onChange={setPhone}>
                <Label>Phone</Label>
                <Input placeholder="0300-1234567" inputMode="tel" autoComplete="off" />
                <FieldError />
              </TextField>

              <TextField name="cnic" value={cnic} onChange={(value) => setCnic(formatCnic(value))}>
                <Label>CNIC number</Label>
                <Input placeholder="35202-1234567-1" inputMode="numeric" autoComplete="off" />
                <Description>13 digits. Dashes are added for you.</Description>
                <FieldError />
              </TextField>
            </div>
          </Card.Content>
        </Card>

        <Card>
          <Card.Header>
            <CardTitle className="text-base font-semibold">Photos</CardTitle>
            <Card.Description>All optional. Big phone photos are made smaller before upload.</Card.Description>
          </Card.Header>
          <Card.Content>
            {/* Narrow pages: the face photo on its own row, the two card photos side by side under it. */}
            <div className="grid grid-cols-2 gap-4 page-md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,1.4fr)] page-md:gap-6">
              {IMAGE_FIELDS.map((field) => (
                <div key={field.key} className={field.key === 'photo' ? 'col-span-2 max-w-56 page-md:col-span-1 page-md:max-w-none' : ''}>
                  <ImagePicker
                    label={field.label}
                    hint={field.hint}
                    shape={field.shape}
                    currentUrl={person?.[`${field.key}_url`]}
                    file={images[field.key].file}
                    removed={images[field.key].removed}
                    error={errors[field.key]?.[0]}
                    onPick={(file) => pickImage(field, file)}
                    onRemove={() => removeImage(field)}
                  />
                </div>
              ))}
            </div>
          </Card.Content>
        </Card>

        <FormActions divided={false}>
          <PendingButton type="submit" size="lg" isPending={save.isPending} icon={<Save className="size-5" aria-hidden="true" />}>
            {isEdit ? 'Save changes' : 'Save person'}
          </PendingButton>
          <LinkButton to={backTo} variant="outline" size="lg">
            Cancel
          </LinkButton>
        </FormActions>
      </Form>
    </>
  )
}
