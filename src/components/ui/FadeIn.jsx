export function FadeIn({ as:Tag='div', index=0, variant='up', className='', style={}, children, ...rest }) {
  return (
    <Tag
      data-fade={variant}
      style={{ '--i': index, ...style }}
      className={className}
      {...rest}
    >
      {children}
    </Tag>
  )
}
export default FadeIn
