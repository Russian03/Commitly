import { createContext, useContext } from 'react'
import type { Permission } from '../platform/notifications'

/** Solo lo hay donde puede haber notificaciones: en la app de Android. */
export const PermissionContext = createContext<Permission | null>(null)

export const usePermission = (): Permission | null => useContext(PermissionContext)
