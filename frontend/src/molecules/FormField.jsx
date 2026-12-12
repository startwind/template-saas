import { Input } from '../atoms/Input';

export function FormField({ label, ...inputProps }) {
  return <label>{label}<Input {...inputProps} /></label>;
}
