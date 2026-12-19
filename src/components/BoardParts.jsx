// The pieces every board shares, so a tool, a hint or the rules look and
// behave the same in all seven games.

import Icon from './Icon.jsx'

export function Tool({ icon, children, on, className = '', ...rest }) {
  return (
    <button type="button" className={`btn ${on ? 'on' : ''} ${className}`} aria-pressed={on} {...rest}>
      <Icon name={icon} />
      {children}
    </button>
  )
}

/** Sits under the toolbar, so a hint arriving never moves the button just tapped. */
export function HintNote({ message }) {
  if (!message) return null
  return (
    <div className={`banner ${message.tone === 'hint' ? '' : message.tone}`} role="status">
      <Icon name={message.tone === 'bad' ? 'cross' : message.tone === 'good' ? 'check' : 'hint'} />
      <span>{message.text}</span>
    </div>
  )
}

/** Folded away by default: the board is the page, the rules are reference. */
export function Rules({ children }) {
  return (
    <details className="rules">
      <summary>How to play</summary>
      <ul>{children}</ul>
    </details>
  )
}
