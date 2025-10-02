import React from 'react'

const base = 'btn font-medium focus-visible:outline-none'
const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  accent: 'btn-accent',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  subtle: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 focus-visible:ring-emerald-500'
}
const sizes = {
  sm: 'btn-sm',
  md: 'btn-md',
  lg: 'btn-lg'
}

export function Button({ as:Comp='button', variant='primary', size='md', className='', children, ...rest }) {
  const cls = [base, variants[variant] || variants.primary, sizes[size] || sizes.md, className].join(' ')
  return <Comp className={cls} {...rest}>{children}</Comp>
}
