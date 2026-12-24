import { Check, Circle } from 'lucide-react'
import { passwordRules } from '../utils/authValidation'
import { t } from '../i18n/index.js'

export default function PasswordRequirements({ password, id, requireSymbol = true }) {
  return <div id={id} className="password-requirements">
    <ul>{passwordRules(password, { requireSymbol }).map((rule) => <li key={rule.label} className={rule.met ? 'is-met' : ''}>
      {rule.met ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" />} {rule.label}
      <span className="sr-only">{rule.met ? t(' — sağlandı') : t(' — henüz sağlanmadı')}</span>
    </li>)}</ul>
  </div>
}
