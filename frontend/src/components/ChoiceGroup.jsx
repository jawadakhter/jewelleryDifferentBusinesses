import { Description, Label, Radio, RadioGroup } from '@heroui/react'
import { Check } from 'lucide-react'

/**
 * One choice out of a few, shown as a row of large rounded buttons; the chosen one is
 * filled and ticked, so it does not depend on colour alone.
 */
export default function ChoiceGroup({ label, description, value, onChange, options, name, className = '' }) {
  return (
    <RadioGroup name={name} value={value} onChange={onChange} className={`gap-2 ${className}`}>
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Radio key={option.value} value={option.value} className="group">
            <Radio.Content className="flex min-h-10 items-center gap-1.5 rounded-full border-2 border-field-border bg-surface px-4 py-1.5 text-sm font-medium text-foreground transition-colors group-data-selected:border-accent group-data-selected:bg-accent-soft group-data-selected:text-accent-soft-foreground group-data-focus-visible:ring-2 group-data-focus-visible:ring-focus group-data-focus-visible:ring-offset-2">
              <Radio.Control className="sr-only">
                <Radio.Indicator />
              </Radio.Control>
              <Check className="hidden size-4 shrink-0 group-data-selected:block" aria-hidden="true" />
              {option.label}
            </Radio.Content>
          </Radio>
        ))}
      </div>
      {description && <Description>{description}</Description>}
    </RadioGroup>
  )
}
