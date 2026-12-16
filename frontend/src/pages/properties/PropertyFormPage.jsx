import { Card, FieldError, Form, Input, Label, Radio, RadioGroup, TextArea, TextField } from '@heroui/react'
import { CircleCheck, Save } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import MoneyField from '../../components/MoneyField'
import { ErrorState, FormActions, LinkButton, LoadingState, PageHeader, PendingButton } from '../../components/ui'
import { api } from '../../lib/api'
import { PROPERTY_TYPES } from '../../lib/constants'
import { useApiMutation, useProperty } from '../../lib/queries'
import { toast } from '../../lib/toast'

export default function PropertyFormPage() {
  const { id } = useParams()

  if (!id) return <PropertyForm />
  return <EditProperty id={id} />
}

function EditProperty({ id }) {
  const { data, isPending, error, refetch } = useProperty(id)

  if (isPending) return <LoadingState />
  if (error) return <ErrorState error={error} onRetry={refetch} />
  return <PropertyForm property={data} />
}

function PropertyForm({ property }) {
  const navigate = useNavigate()
  const isEdit = Boolean(property)

  const [type, setType] = useState(property?.type ?? 'plot')
  const [title, setTitle] = useState(property?.title ?? '')
  const [location, setLocation] = useState(property?.location ?? '')
  const [size, setSize] = useState(property?.size ?? '')
  const [totalPrice, setTotalPrice] = useState(property?.total_price ?? null)
  const [purchaseDate, setPurchaseDate] = useState(property?.purchase_date ?? '')
  const [notes, setNotes] = useState(property?.notes ?? '')

  const save = useApiMutation((body) =>
    isEdit ? api(`/properties/${property.id}`, { method: 'PUT', body }) : api('/properties', { method: 'POST', body }),
  )

  function handleSubmit(event) {
    event.preventDefault()
    save.mutate(
      {
        type,
        title: title.trim(),
        location: location.trim() || null,
        size: size.trim() || null,
        total_price: totalPrice,
        purchase_date: purchaseDate || null,
        notes: notes.trim() || null,
      },
      {
        onSuccess: ({ data }) => {
          toast.success(isEdit ? 'Property updated' : 'Property added')
          navigate(`/properties/${data.id}`, { replace: true })
        },
        onError: (err) => {
          if (!Object.keys(err.errors ?? {}).length) toast.danger(err.message)
        },
      },
    )
  }

  const backTo = isEdit ? `/properties/${property.id}` : '/properties'

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit property' : 'Add property'}
        description={isEdit ? property.title : 'You can add the partners on the next screen.'}
        back={{ to: backTo, label: isEdit ? 'Back to property' : 'Properties' }}
      />

      {/* The form uses the whole width of the page: one field per row on a phone, two side
          by side from a tablet on, three on a wide screen. Every row is full at each size. */}
      <Card>
        <Card.Content>
          <Form onSubmit={handleSubmit} validationErrors={save.error?.errors} className="flex flex-col gap-7">
            <RadioGroup name="type" value={type} onChange={setType} isRequired>
              <Label>What was bought?</Label>
              <div className="mt-1 grid grid-cols-3 gap-2 sm:gap-4">
                {PROPERTY_TYPES.map(({ key, label, icon: Icon }) => (
                  <Radio key={key} value={key} className="group">
                    <Radio.Content className="relative flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-field-border bg-surface px-2 py-4 text-muted transition-colors group-data-selected:border-accent group-data-selected:bg-accent-soft group-data-selected:text-accent group-data-focus-visible:ring-2 group-data-focus-visible:ring-focus group-data-focus-visible:ring-offset-2">
                      <Radio.Control className="sr-only">
                        <Radio.Indicator />
                      </Radio.Control>
                      {/* A tick on the chosen one, so it does not depend on colour alone. */}
                      <CircleCheck
                        className="absolute top-2 right-2 size-5 opacity-0 transition-opacity group-data-selected:opacity-100"
                        aria-hidden="true"
                      />
                      <Icon className="size-6" aria-hidden="true" />
                      <span className="text-sm font-semibold text-foreground">{label}</span>
                    </Radio.Content>
                  </Radio>
                ))}
              </div>
              <FieldError />
            </RadioGroup>

            <div className="grid grid-cols-1 gap-6 page-sm:grid-cols-2 page-lg:grid-cols-3">
              <TextField name="title" value={title} onChange={setTitle} isRequired autoFocus={!isEdit}>
                <Label>Name</Label>
                <Input placeholder="e.g. Plot 12, Block C" />
                <FieldError />
              </TextField>

              <TextField name="location" value={location} onChange={setLocation}>
                <Label>Location</Label>
                <Input placeholder="e.g. Gulshan-e-Iqbal, Karachi" />
                <FieldError />
              </TextField>

              <TextField name="size" value={size} onChange={setSize}>
                <Label>Size</Label>
                <Input placeholder="e.g. 120 sq yd" />
                <FieldError />
              </TextField>

              <MoneyField
                label="Total price"
                name="total_price"
                value={totalPrice}
                onChange={setTotalPrice}
                isRequired
                description="The full price of the property."
              />

              <TextField name="purchase_date" type="date" value={purchaseDate} onChange={setPurchaseDate}>
                <Label>Purchase date</Label>
                <Input />
                <FieldError />
              </TextField>

              <TextField name="notes" value={notes} onChange={setNotes}>
                <Label>Notes</Label>
                <TextArea rows={3} placeholder="Anything worth remembering (optional)" />
                <FieldError />
              </TextField>
            </div>

            <FormActions>
              <PendingButton type="submit" size="lg" isPending={save.isPending} icon={<Save className="size-5" aria-hidden="true" />}>
                {isEdit ? 'Save changes' : 'Save property'}
              </PendingButton>
              <LinkButton to={backTo} variant="outline" size="lg">
                Cancel
              </LinkButton>
            </FormActions>
          </Form>
        </Card.Content>
      </Card>
    </>
  )
}
