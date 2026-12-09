import { Description, FieldError, InputGroup, Label, TextField } from '@heroui/react'
import { useLayoutEffect, useRef } from 'react'
import { formatInWords, formatNumber } from '../lib/format'

/**
 * Rupee amount input. Shows commas while typing ("1,500,000") and the amount
 * in words below ("= 15 lakh"). `value` is a whole number or null.
 */
export default function MoneyField({ label, name, value, onChange, isRequired, autoFocus, description }) {
  const inputRef = useRef(null)
  const digitsBeforeCaret = useRef(null)
  const display = value == null ? '' : formatNumber(value)

  // Adding commas moves the text around, so put the caret back after the same digit.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (digitsBeforeCaret.current == null || !input || document.activeElement !== input) return

    let position = 0
    let digits = 0
    while (position < input.value.length && digits < digitsBeforeCaret.current) {
      if (/\d/.test(input.value[position])) digits++
      position++
    }
    input.setSelectionRange(position, position)
    digitsBeforeCaret.current = null
  })

  function handleChange(text) {
    const caret = inputRef.current?.selectionStart ?? text.length
    digitsBeforeCaret.current = text.slice(0, caret).replace(/\D/g, '').length

    const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12)
    onChange(digits === '' ? null : Number(digits))
  }

  const inWords = formatInWords(value)

  return (
    <TextField name={name} value={display} onChange={handleChange} isRequired={isRequired} autoFocus={autoFocus}>
      <Label>{label}</Label>
      <InputGroup>
        <InputGroup.Prefix>
          <span className="text-sm font-medium text-muted">Rs</span>
        </InputGroup.Prefix>
        <InputGroup.Input ref={inputRef} inputMode="numeric" autoComplete="off" placeholder="0" />
      </InputGroup>
      {(inWords || description) && <Description>{inWords ? `= ${inWords}` : description}</Description>}
      <FieldError />
    </TextField>
  )
}
