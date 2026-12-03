const configuredPhone = import.meta.env.VITE_SUPPORT_PHONE?.trim() ?? ''

export const supportPhone = /^\+?[0-9 ()-]{6,25}$/.test(configuredPhone) ? configuredPhone : ''
export const supportTel = supportPhone ? supportPhone.replace(/[ ()-]/g, '') : ''
