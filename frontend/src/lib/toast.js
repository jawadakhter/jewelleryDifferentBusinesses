import { toast as heroToast } from '@heroui/react'

// HeroUI hides a message after 4 seconds, too quick for many older users to read it.
const SHOWN_FOR = { success: 8000, danger: 12000 }

/** HeroUI's pop-up messages, shown for longer. Use this instead of HeroUI's `toast`. */
export const toast = {
  success: (message, options) => heroToast.success(message, { timeout: SHOWN_FOR.success, ...options }),
  danger: (message, options) => heroToast.danger(message, { timeout: SHOWN_FOR.danger, ...options }),
}
